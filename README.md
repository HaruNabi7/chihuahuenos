# Chihuahueños · Proyecto final

Next.js 14 con App Router sirve la interfaz. Next redirige internamente las llamadas de la página a la API NestJS, y la API se conecta a PostgreSQL. La copia del código de NestJS coincide con el proyecto original.

## Arrancar en Windows

1. Extrae todo el ZIP y abre en VS Code la carpeta que contiene `compose.yaml`.
2. Inicia Docker Desktop.
3. Ejecuta `docker compose up --build`.
4. Abre http://127.0.0.1:5173.

La primera compilación descarga las imágenes y las dependencias. Compose crea un volumen propio para la entrega, separado de los datos locales del proyecto original. La carga inicial prepara un viaje de ejemplo en cada una de las cuatro rutas con tarifas de demostración. En reinicios conserva las ventas y evita crear viajes adicionales en las rutas que ya tienen uno. Detén los procesos con `docker compose down` para liberar el puerto y conservar los datos.

## Cuentas y demostración

- Admin: `admin@chihuahuenos.com`
- Cliente: `cliente@chihuahuenos.com`
- Contraseña inicial: `123456`

En el panel de administración, abre Viajes programados y elige Ver asientos. Para probar la exclusión simultánea, abre el mismo viaje con dos cuentas verificadas en dos ventanas de navegador separadas. Selecciona el mismo asiento desde ambas. La reserva debe aparecer en una sesión y la otra debe mostrar el asiento apartado o recibir un conflicto. Actualiza el panel admin para comprobar el estado.

La cuenta cliente nace sin verificar. Solo para la base aislada de la demo, puedes habilitar la cuenta de prueba: ejecuta `docker compose exec db psql -U postgres -d chihuahueno_db` y luego:

```sql
UPDATE users SET "isVerified" = true
WHERE email = 'cliente@chihuahuenos.com' AND role = 'CLIENT';
```

Cierra sesión y entra otra vez después del ajuste.

## Bonus de identidad

Copia `.env.example` como `.env` junto a `compose.yaml` y proporciona un bucket S3, su región y las credenciales autorizadas para subir archivos. Ejecuta `docker compose up -d --force-recreate backend`. Registra otra cuenta de prueba y carga una imagen ficticia JPG, PNG o WebP, o un PDF, de hasta 5 MB. Usa esa cuenta para demostrar la subida real. Las credenciales se guardan únicamente en tu archivo local y nunca deben entrar al ZIP de entrega.

Los valores predeterminados y las cuentas de demostración están pensados para uso local. El puerto de la aplicación se publica solo en 127.0.0.1.
