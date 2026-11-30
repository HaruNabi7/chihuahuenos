const api = 'http://backend:4000';
const routes = [
  { origin: 'Oaxaca', destination: 'Puebla', basePrice: 450 },
  { origin: 'Chihuahua', destination: 'Nuevo León', basePrice: 850 },
  { origin: 'Baja California Norte', destination: 'Baja California Sur', basePrice: 700 },
  { origin: 'Chihuahua', destination: 'CDMX', basePrice: 1100 },
];

async function request(path, body, token) {
  const response = await fetch(api + path, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) } : {},
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(path + ' respondió HTTP ' + response.status);
  return response.json();
}

const existing = await request('/routes');
const trips = await request('/trips');
const missing = routes.map((route, index) => ({
  route,
  index,
  saved: existing.find(item => item.origin === route.origin && item.destination === route.destination),
})).filter(({ saved }) => !saved || !trips.some(trip => trip.route?.routeId === saved.routeId));

if (missing.length) {
  const { token } = await request('/auth/login', { email: 'admin@chihuahuenos.com', password: '123456' });
  for (const { route, index, saved } of missing) {
    const { routeId } = saved ?? await request('/routes', route, token);
    const departure = new Date(Date.now() + (index + 1) * 86400000);
    await request('/trips', {
      routeId,
      departureTime: departure.toISOString(),
      busNumber: 'DEMO-' + (index + 1),
      totalSeats: 40,
    }, token);
  }
}

console.log('Rutas y viajes iniciales disponibles.');
