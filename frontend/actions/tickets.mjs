import { request } from '../helpers/api.mjs';

export const purchaseTickets = (body) => request('/tickets/purchase', { method: 'POST', body });

export const listSeats = (tripId) => request('/tickets/trip/' + tripId);
export const holdSeats = (body) => request('/tickets/hold', { method: 'POST', body });
