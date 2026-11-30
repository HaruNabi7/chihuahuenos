import { $, status, node } from './dom.mjs';
import { request, setToken } from './api.mjs';
import { signIn, register, verifyIdentity } from '../actions/auth.mjs';
import { listRoutes, createRoute } from '../actions/routes.mjs';
import { listTrips, getTrip, createTrip } from '../actions/trips.mjs';
import { holdSeats, listSeats, purchaseTickets } from '../actions/tickets.mjs';

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const auth = $('#auth');
const booking = $('#booking');
let session = null;
let trips = [];
let trip = null;
let selected = new Set();
let expiresAt = 0;
let bookingBusy = false;
let seatVersion = 0;
let pendingRelease = Promise.resolve();
let registering = false;



function bindForm(selector, submit) {
  const form = $(selector);
  const output = form.querySelector('[role="status"]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button:not([type="button"])');
    button.disabled = true;
    status(output);
    try {
      await submit(new FormData(form), form, output);
    } catch (error) {
      status(output, error.message, true);
    } finally {
      button.disabled = false;
      if (form.id === 'purchase-form') updatePurchaseButton();
    }
  });
}

function renderTrips() {
  const filter = new FormData($('#search'));
  const normalize = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();
  const matches = trips.filter(({ route }) => route?.isActive &&
    normalize(route.origin).includes(normalize(filter.get('origin'))) &&
    normalize(route.destination).includes(normalize(filter.get('destination'))));
  $('#trips').replaceChildren(...matches.map((item) => {
    const card = node('article', '', 'panel');
    const open = node('button', 'Ver asientos');
    open.addEventListener('click', () => openBooking(item));
    const date = new Date(item.departureTime);
    const departure = Number.isNaN(date.getTime()) ? item.departureTime : date.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
    card.append(node('h3', item.route.origin + ' → ' + item.route.destination),
      node('p', departure), node('p', money.format(item.route.basePrice) + ' por asiento'), open);
    return card;
  }));
  status($('#trip-status'), matches.length ? '' : 'No hay viajes para esta búsqueda.');
}

async function loadTrips() {
  status($('#trip-status'), 'Cargando viajes…');
  $('#refresh').hidden = true;
  try {
    trips = await listTrips();
    renderAdminTrips();
    renderTrips();
  } catch (error) {
    status($('#trip-status'), error.message, true);
    $('#refresh').hidden = false;
  }
}

function openAccount() {
  $('#auth-form').hidden = Boolean(session);
  $('#profile-form').hidden = !session;
  if (session) {
    const { fullName, email, isVerified } = session.user;
    $('#profile-info').textContent = fullName + ' · ' + email + ' · ' +
      (isVerified ? 'Identidad verificada' : 'Identidad pendiente');
    $('#verify-fields').hidden = isVerified;
  }
  if (!auth.open) auth.showModal();
}

function updateSession() {
  setToken(session?.token ?? null);
  $('#account').textContent = session ? 'Mi cuenta' : 'Iniciar sesión';
  $('#logout').hidden = !session;
  $('#admin').hidden = session?.user.role !== 'ADMIN';
  if (!$('#admin').hidden) loadRoutes();
  else {
    $('#admin-occupancy').close();
    $('#admin-seats').replaceChildren();
  }
  renderAdminTrips();
}

async function loadRoutes() {
  try {
    const routes = await listRoutes();
    $('#trip-form select').replaceChildren(...routes.filter(r => r.isActive).map((route) => {
      const option = node('option', route.origin + ' → ' + route.destination);
      option.value = route.routeId;
      return option;
    }));
  } catch (error) {
    status($('#trip-form p'), error.message, true);
  }
}

function updatePurchaseButton() {
  $('#purchase').disabled = bookingBusy || !session?.user.isVerified || !selected.size || !$('#receipt').hidden;
}

function renderSeats() {
  $('#seats').replaceChildren(...trip.tickets.map((ticket) => {
    const seat = node('button', String(ticket.seatNumber));
    seat.disabled = bookingBusy || (ticket.status !== 'AVAILABLE' && !selected.has(ticket.seatNumber)) || !$('#receipt').hidden;
    seat.setAttribute('aria-label', 'Asiento ' + ticket.seatNumber + (seat.disabled ? ', no disponible' : ''));
    seat.setAttribute('aria-pressed', String(selected.has(ticket.seatNumber)));
    seat.addEventListener('click', () => changeSeat(ticket.seatNumber));
    return seat;
  }));
  updateTotal();
}

function setBookingBusy(busy) {
  bookingBusy = busy;
  seatVersion++;
  booking.querySelector('.close').disabled = busy;
  if (trip) renderSeats();
}

async function refreshSeats() {
  const current = trip;
  const version = seatVersion;
  if (!booking.open || !current || bookingBusy || !$('#receipt').hidden) return;
  try {
    const seats = await listSeats(current.tripId);
    if (trip === current && seatVersion === version && booking.open) {
      current.tickets = seats;
      renderSeats();
    }
  } catch {
    // Keep the last map available during a transient network error.
  }
}

async function changeSeat(seatNumber) {
  if (!session?.user.isVerified || bookingBusy) return;
  const next = new Set(selected);
  if (next.has(seatNumber)) next.delete(seatNumber);
  else next.add(seatNumber);
  status($('#hold-status'));
  setBookingBusy(true);
  try {
    const result = await holdSeats({ tripId: trip.tripId, seatNumbers: [...next] });
    selected = new Set(result.seatNumbers);
    expiresAt = result.expiresAt ? Date.parse(result.expiresAt) : 0;
    trip.tickets = result.tickets;
    updateClock();
  } catch (error) {
    status($('#hold-status'), error.message, true);
  } finally {
    setBookingBusy(false);
    void refreshSeats();
  }
}

function updateClock() {
  const clock = $('#hold-clock');
  clock.hidden = !expiresAt;
  if (!expiresAt) return;
  const seconds = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
  if (!seconds && !bookingBusy) {
    selected.clear();
    expiresAt = 0;
    clock.hidden = true;
    status($('#hold-status'), 'La reserva venció. Vuelve a elegir tus asientos.', true);
    renderSeats();
    void refreshSeats();
    return;
  }
  clock.textContent = 'Reserva restante ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

booking.addEventListener('cancel', event => {
  if (bookingBusy) event.preventDefault();
});
booking.addEventListener('close', () => {
  if (selected.size && trip) {
    pendingRelease = holdSeats({ tripId: trip.tripId, seatNumbers: [] }).catch(() => {});
  }
  selected.clear();
  expiresAt = 0;
  seatVersion++;
});
setInterval(updateClock, 1000);
setInterval(refreshSeats, 5000);

function updateTotal() {
  const total = trip.tickets.reduce((sum, ticket) => selected.has(ticket.seatNumber) ? sum + ticket.price : sum, 0);
  $('#total').textContent = 'Total ' + money.format(total);
  updatePurchaseButton();
}

async function openBooking(item) {
  trip = null;
  selected.clear();
  expiresAt = 0;
  updateClock();
  status($('#hold-status'));
  $('#receipt').hidden = true;
  $('#purchase-form').reset();
  $('#purchase-form').hidden = true;
  status($('#purchase-form p[role]'));
  $('#seats').replaceChildren();
  $('#booking-account').hidden = true;
  $('#booking-route').textContent = item.route.origin + ' → ' + item.route.destination;
  $('#booking-help').textContent = 'Cargando asientos…';
  booking.showModal();
  try {
    await pendingRelease;
    const [detail, tickets] = await Promise.all([getTrip(item.tripId), listSeats(item.tripId)]);
    detail.tickets = tickets;
    if (!booking.open || $('#booking-route').textContent !== item.route.origin + ' → ' + item.route.destination) return;
    trip = detail;
    const verified = session?.user.isVerified;
    $('#booking-help').textContent = verified ? 'Elige uno o más asientos.' :
      session ? 'Verifica tu identidad para comprar boletos.' : 'Inicia sesión para comprar boletos.';
    $('#booking-account').hidden = Boolean(verified);
    $('#purchase-form').hidden = !verified;
    renderSeats();
  } catch (error) {
    $('#booking-help').textContent = error.message;
  }
}

$('#search').addEventListener('submit', (event) => {
  event.preventDefault();
  if ($('#refresh').hidden) renderTrips();
  else loadTrips();
});
$('#refresh').addEventListener('click', loadTrips);
$('#account').addEventListener('click', openAccount);
$('#logout').addEventListener('click', () => {
  session = null;
  updateSession();
});
document.querySelectorAll('.close').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
$('#booking-account').addEventListener('click', () => { booking.close(); openAccount(); });
$('#register-toggle').addEventListener('click', () => {
  registering = !registering;
  $('#name-label').hidden = !registering;
  $('#name-label input').required = registering;
  $('#auth-form input[name="password"]').autocomplete = registering ? 'new-password' : 'current-password';
  $('#auth-submit').textContent = registering ? 'Crear cuenta' : 'Iniciar sesión';
  $('#register-toggle').textContent = registering ? 'Ya tengo cuenta' : 'Crear cuenta';
  status($('#auth-form p'));
});
bindForm('#auth-form', async (data, form) => {
  const body = { email: data.get('email').trim(), password: data.get('password') };
  if (registering) body.fullName = data.get('fullName').trim();
  session = await (registering ? register(body) : signIn(body));
  form.reset();
  updateSession();
  openAccount();
});
bindForm('#profile-form', async (body, form, output) => {
  if (body.get('file').size > 5 * 1024 * 1024) throw new Error('El archivo supera los 5 MB.');
  const result = await verifyIdentity(session.user.userId, body);
  session.user = result.user;
  form.reset();
  openAccount();
  status(output, result.message);
});
bindForm('#purchase-form', async (data) => {
  const body = { tripId: trip.tripId, seatNumbers: [...selected] };
  const passengerName = data.get('passengerName').trim();
  if (passengerName) body.passengerName = passengerName;
  setBookingBusy(true);
  let purchased;
  try {
    purchased = await purchaseTickets(body);
  } catch (error) {
    void Promise.resolve().then(refreshSeats);
    throw error;
  } finally {
    setBookingBusy(false);
  }
  expiresAt = 0;
  updateClock();
  const receipt = $('#receipt');
  receipt.replaceChildren(node('h3', 'Compra confirmada'), ...purchased.map(ticket =>
    node('p', 'Asiento ' + ticket.seatNumber + ' · ' + money.format(ticket.price) + ' · Folio ' + ticket.ticketId)));
  receipt.hidden = false;
  $('#purchase-form').hidden = true;
  const sold = new Set(purchased.map(ticket => ticket.seatNumber));
  trip.tickets.forEach(ticket => { if (sold.has(ticket.seatNumber)) ticket.status = 'SOLD'; });
  selected.clear();
  renderSeats();
});
bindForm('#route-form', async (data, form, output) => {
  const body = Object.fromEntries(data);
  body.basePrice = Number(body.basePrice);
  await createRoute(body);
  form.reset();
  status(output, 'Ruta creada.');
  await loadRoutes();
});
bindForm('#trip-form', async (data, form, output) => {
  const body = Object.fromEntries(data);
  body.totalSeats = Number(body.totalSeats);
  body.departureTime = new Date(body.departureTime).toISOString();
  await createTrip(body);
  form.reset();
  status(output, 'Viaje programado.');
  await loadTrips();
});
let occupancyTrip = null;
let occupancyRequest = 0;
const occupancy = $('#admin-occupancy');
const seatLabels = { AVAILABLE: 'Disponible', HELD: 'Apartado', SOLD: 'Vendido' };

function renderAdminTrips() {
  if (session?.user.role !== 'ADMIN') return;
  const rows = [...trips].sort((a, b) => a.departureTime.localeCompare(b.departureTime)).map(item => {
    const row = node('tr', '');
    const label = item.route ? item.route.origin + ' → ' + item.route.destination : 'Ruta sin asignar';
    const date = new Date(item.departureTime);
    const departure = Number.isNaN(date.getTime()) ? item.departureTime : date.toLocaleString('es-MX');
    const button = node('button', 'Ver asientos', 'light');
    button.type = 'button';
    button.addEventListener('click', () => {
      occupancyTrip = item.tripId;
      $('#admin-occupancy-title').textContent = label + ' · ' + departure;
      $('#admin-seats').replaceChildren();
      occupancy.showModal();
      loadAdminSeats();
    });
    const action = node('td', '');
    action.append(button);
    row.append(node('td', label), node('td', departure), node('td', item.busNumber), action);
    return row;
  });
  $('#admin-trips').replaceChildren(...rows);
  status($('#admin-trips-status'), rows.length ? '' : 'Todavía no hay viajes programados.');
}

async function loadAdminSeats() {
  if (session?.user.role !== 'ADMIN' || !occupancy.open) return;
  const version = ++occupancyRequest;
  const output = $('#admin-occupancy-status');
  status(output, 'Cargando asientos…');
  try {
    const seats = await request('/tickets/admin/trip/' + encodeURIComponent(occupancyTrip));
    if (version !== occupancyRequest || !occupancy.open || session?.user.role !== 'ADMIN') return;
    const counts = { AVAILABLE: 0, HELD: 0, SOLD: 0 };
    const rows = seats.map(seat => {
      counts[seat.status]++;
      const row = node('tr', '');
      const state = node('td', seatLabels[seat.status], 'seat-state');
      state.dataset.state = seat.status;
      row.append(node('td', String(seat.seatNumber)), state,
        node('td', seat.passengerName || '—'), node('td', money.format(seat.price)),
        node('td', seat.status === 'SOLD' ? seat.ticketId : '—'));
      return row;
    });
    $('#admin-seats').replaceChildren(...rows);
    status(output, seats.length + ' en total · ' + counts.AVAILABLE + ' disponibles · ' +
      counts.HELD + ' apartados · ' + counts.SOLD + ' vendidos');
  } catch (error) {
    if (version === occupancyRequest && occupancy.open) status(output, error.message, true);
  }
}

$('#admin-refresh').addEventListener('click', loadTrips);
$('#admin-refresh-seats').addEventListener('click', loadAdminSeats);
occupancy.addEventListener('close', () => { occupancyRequest++; });

loadTrips();
