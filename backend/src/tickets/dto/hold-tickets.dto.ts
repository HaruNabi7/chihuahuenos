import { IsArray, IsInt, IsPositive, IsUUID } from 'class-validator';

export class HoldTicketsDto {
  @IsUUID()
  tripId: string;

  @IsArray()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  seatNumbers: number[];
}
