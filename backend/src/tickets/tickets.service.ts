import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket, TicketStatus } from './entities/ticket.entity';
import { HoldTicketsDto } from './dto/hold-tickets.dto';
import { PurchaseTicketDto } from './dto/purchase-tickets.dto';
import { User } from '../auth/entities/user.entity';

const HOLD_MS = 5 * 60 * 1000;

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
  ) {}

  private seats(repository: Repository<Ticket>, tripId: string) {
    return repository.createQueryBuilder('ticket')
      .addSelect(['ticket.heldByUserId', 'ticket.holdExpiresAt'])
      .where('ticket."tripId" = :tripId', { tripId })
      .orderBy('ticket.seatNumber', 'ASC')
      .addOrderBy('ticket.ticketId', 'ASC');
  }

  private publicSeat(ticket: Ticket, now: number) {
    return {
      ticketId: ticket.ticketId,
      seatNumber: ticket.seatNumber,
      routeName: ticket.routeName,
      price: ticket.price,
      status: ticket.status === TicketStatus.SOLD
        ? TicketStatus.SOLD
        : (ticket.holdExpiresAt?.getTime() ?? 0) > now ? 'HELD' : TicketStatus.AVAILABLE,
    };
  }

  async findByTrip(tripId: string, includeSaleDetails = false) {
    const tickets = await this.seats(this.ticketRepository, tripId).getMany();
    const now = Date.now();
    return tickets.map(ticket => ({
      ...this.publicSeat(ticket, now),
      ...(includeSaleDetails && ticket.status === TicketStatus.SOLD
        ? { passengerName: ticket.passengerName }
        : {}),
    }));
  }

  async hold(dto: HoldTicketsDto, user: User) {
    const requested = new Set(dto.seatNumbers);
    return this.ticketRepository.manager.transaction(async manager => {
      const repository = manager.getRepository(Ticket);
      const tickets = await this.seats(repository, dto.tripId).setLock('pessimistic_write').getMany();
      const now = Date.now();
      const selected = tickets.filter(ticket => requested.has(ticket.seatNumber));
      if (selected.length !== requested.size) {
        throw new NotFoundException('Uno o más asientos no existen en este viaje');
      }
      const blocked = selected.filter(ticket =>
        ticket.status === TicketStatus.SOLD ||
        (ticket.heldByUserId !== user.userId && (ticket.holdExpiresAt?.getTime() ?? 0) > now));
      if (blocked.length) {
        throw new ConflictException('Asientos no disponibles: ' + blocked.map(ticket => ticket.seatNumber).join(', '));
      }

      const owned = tickets.filter(ticket => ticket.heldByUserId === user.userId);
      const deadlines = owned.map(ticket => ticket.holdExpiresAt?.getTime() ?? 0)
        .filter(expiry => expiry > now);
      const expiresAt = selected.length ? new Date(Math.min(now + HOLD_MS, ...deadlines)) : null;
      const changed = tickets.filter(ticket => requested.has(ticket.seatNumber) || ticket.heldByUserId === user.userId);
      for (const ticket of changed) {
        const keep = requested.has(ticket.seatNumber);
        ticket.heldByUserId = keep ? user.userId : null;
        ticket.holdExpiresAt = keep ? expiresAt : null;
      }
      if (changed.length) await repository.save(changed);
      return { expiresAt, seatNumbers: [...requested], tickets: tickets.map(ticket => this.publicSeat(ticket, now)) };
    });
  }

  async purchase(dto: PurchaseTicketDto, user: User) {
    if (!user.isVerified) {
      throw new ForbiddenException('Debes verificar tu identidad antes de comprar boletos');
    }
    const passengerName = dto.passengerName?.trim() || user.fullName;
    if (!passengerName) throw new BadRequestException('El nombre del comprador es obligatorio');
    const requested = new Set(dto.seatNumbers);

    return this.ticketRepository.manager.transaction(async manager => {
      const repository = manager.getRepository(Ticket);
      const tickets = await this.seats(repository, dto.tripId)
        .andWhere('ticket.seatNumber IN (:...seats)', { seats: [...requested] })
        .setLock('pessimistic_write')
        .getMany();
      if (tickets.length !== requested.size) {
        throw new NotFoundException('Uno o más asientos no existen en este viaje');
      }
      const now = Date.now();
      if (tickets.some(ticket => ticket.status === TicketStatus.SOLD ||
        ticket.heldByUserId !== user.userId || (ticket.holdExpiresAt?.getTime() ?? 0) <= now)) {
        throw new ConflictException('La reserva venció o alguno de los asientos ya no está disponible');
      }
      for (const ticket of tickets) {
        ticket.status = TicketStatus.SOLD;
        ticket.passengerName = passengerName;
        ticket.user = user;
        ticket.heldByUserId = null;
        ticket.holdExpiresAt = null;
      }
      await repository.save(tickets);
      return tickets.map(ticket => ({ ...this.publicSeat(ticket, now), passengerName }));
    });
  }
}
