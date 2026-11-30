import { request } from '../helpers/api.mjs';

export const listTrips = () => request('/trips');
export const getTrip = (id) => request('/trips/' + id);
export const createTrip = (body) => request('/trips', { method: 'POST', body });
