export default function Dashboard() {
  return (
<section id="admin" hidden aria-labelledby="admin-title">
<h2 id="admin-title">Administración</h2>
<div className="grid">
<form id="route-form" className="panel">
<h3>Crear ruta</h3><label>Origen<input name="origin" required minLength="2" /></label><label>Destino<input name="destination" required minLength="2" /></label><label>Precio base (MXN)<input name="basePrice" type="number" required min="0.01" step="0.01" /></label><button>Guardar ruta</button><p role="status"></p>
</form>
<form id="trip-form" className="panel">
<h3>Programar viaje</h3><label>Ruta<select name="routeId" required></select></label><label>Salida<input name="departureTime" type="datetime-local" required /></label><label>Número de autobús<input name="busNumber" required /></label><label>Asientos<input name="totalSeats" type="number" required min="1" defaultValue="40" /></label><button>Guardar viaje</button><p role="status"></p>
</form>
</div>
<section className="panel" aria-labelledby="admin-trips-title">
<h3 id="admin-trips-title">Viajes programados</h3>
<button type="button" id="admin-refresh" className="light">Actualizar viajes</button>
<p id="admin-trips-status" role="status"></p>
<div className="table-scroll"><table className="admin-table">
<thead><tr><th scope="col">Ruta</th><th scope="col">Salida</th><th scope="col">Autobús</th><th scope="col">Ocupación</th></tr></thead>
<tbody id="admin-trips"></tbody>
</table></div>
</section>
<dialog id="admin-occupancy" aria-labelledby="admin-occupancy-title">
<div className="dialog-head"><h2 id="admin-occupancy-title">Ocupación del viaje</h2><button type="button" className="light close">Cerrar</button></div>
<button type="button" id="admin-refresh-seats" className="light">Actualizar asientos</button>
<p id="admin-occupancy-status" role="status"></p>
<div className="table-scroll"><table className="admin-table">
<thead><tr><th scope="col">Asiento</th><th scope="col">Estado</th><th scope="col">Pasajero</th><th scope="col">Precio</th><th scope="col">Folio</th></tr></thead>
<tbody id="admin-seats"></tbody>
</table></div>
</dialog>
</section>
  );
}
