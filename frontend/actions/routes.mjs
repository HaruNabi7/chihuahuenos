import { request } from '../helpers/api.mjs';

export const listRoutes = () => request('/routes');
export const createRoute = (body) => request('/routes', { method: 'POST', body });
