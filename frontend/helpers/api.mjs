const api = '/api/chihuahuenos';
let token = null;

export function setToken(value) { token = value; }

export async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetch(api + path, { method, headers, body });
  } catch {
    throw new Error('No se pudo conectar a la API en ' + api + '. Revisa que el backend esté iniciado.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const message = result?.message;
    throw new Error(Array.isArray(message) ? message.join(' · ') : message || 'Error HTTP ' + response.status);
  }
  return result;
}
