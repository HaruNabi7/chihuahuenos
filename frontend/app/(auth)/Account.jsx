export default function Account() {
  return (
<dialog id="auth" aria-labelledby="auth-title"><div className="dialog-head"><h2 id="auth-title">Mi cuenta</h2><button type="button" className="light close">Cerrar</button></div>
<form id="auth-form"><label id="name-label" hidden>Nombre completo<input name="fullName" autoComplete="name" /></label><label>Correo<input name="email" type="email" required autoComplete="email" /></label><label>Contraseña<input name="password" type="password" required minLength="6" autoComplete="current-password" /></label><button id="auth-submit">Iniciar sesión</button><button type="button" id="register-toggle" className="light">Crear cuenta</button><p role="status"></p></form>
<form id="profile-form" hidden><p id="profile-info"></p><div id="verify-fields"><label>Documento de identidad (imagen o PDF, hasta 5 MB)<input name="file" type="file" required accept=".jpg,.jpeg,.png,.webp,.pdf" /></label><button>Verificar identidad</button></div><p role="status"></p></form></dialog>
  );
}
