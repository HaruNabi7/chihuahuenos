export default function Booking() {
  return (
<dialog id="booking" aria-labelledby="booking-title"><div className="dialog-head"><h2 id="booking-title">Elige tus asientos</h2><button type="button" className="light close">Cerrar</button></div>
<p id="booking-route"></p><p id="booking-help"></p><p id="hold-clock" hidden></p><p id="hold-status" role="status"></p><div id="seats" className="seats" aria-label="Asientos"></div>
<form id="purchase-form"><label>Nombre del pasajero (opcional)<input name="passengerName" autoComplete="name" /></label><p id="total"></p><button id="purchase">Comprar boletos</button><p role="status"></p></form>
<button id="booking-account" className="light" hidden>Ir a mi cuenta</button><div id="receipt" hidden></div></dialog>
  );
}
