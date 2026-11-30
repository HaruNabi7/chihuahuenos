# Chihuahueños · Proyecto final

## Arrancar en Windows

1. Extrae todo el ZIP y abre en VS Code la carpeta que contiene `compose.yaml`.
2. Inicia Docker Desktop.
3. Ejecuta `docker compose up --build`.
4. Abre http://127.0.0.1:5173 que es para la página :D.

## Cuentas y demostración

- Admin: `admin@chihuahuenos.com`
- Cliente: `cliente@chihuahuenos.com`
- Contraseña inicial: `123456`

En el panel de administración, abre Viajes programados y elige Ver asientos. Para probar la exclusión simultánea, abre el mismo viaje con dos cuentas verificadas en dos ventanas de navegador separadas. Selecciona el mismo asiento desde ambas. La reserva debe aparecer en una sesión y la otra debe mostrar el asiento apartado o recibir un conflicto. Actualiza el panel admin para comprobar el estado.

La cuenta cliente nace sin verificar. Solo para la base aislada de la demo
Cierra sesión y entra otra vez después del ajuste.

## Bonus de identidad


Los valores predeterminados y las cuentas de demostración están pensados para uso local. El puerto de la aplicación se publica solo en 127.0.0.1.
