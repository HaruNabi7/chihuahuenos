export default function Trips() {
  return (
<section id="viajes" aria-labelledby="viajes-title">

<form id="search" className="panel filters">
<label>Origen<input name="origin" placeholder="Ciudad de salida" /></label>
<label>Destino<input name="destination" placeholder="Ciudad de llegada" /></label>
<button>Buscar viajes</button>
</form>
<h2 id="viajes-title">Viajes disponibles</h2>
<p id="trip-status" role="status"></p><button id="refresh" className="light" hidden>Volver a cargar</button>
<div id="trips" className="grid"></div>
</section>
  );
}
