export default function Header() {
  return (
<header><div className="wrap bar"><a className="brand" href="#inicio"><span className="brand-mark" aria-hidden="true"><img src="/chihuahua.png" alt="" width={46} height={46} /></span>Chihuahueños</a><nav><a href="#viajes">Viajes</a><button id="account" className="light">Iniciar sesión</button><button id="logout" className="light" hidden>Cerrar sesión</button></nav></div></header>
  );
}
