import { request } from '../helpers/api.mjs';

export const signIn = (body) => request('/auth/login', { method: 'POST', body });
export const register = (body) => request('/auth/register', { method: 'POST', body });
export const verifyIdentity = (userId, body) => request('/auth/verify-identity/' + userId, { method: 'POST', body });
