# Lista de la compra

App compartida (Expo / React Native) con Supabase.

## Arrancar

1. Crea `.env.local` a partir de `.env.example`.
2. En el SQL Editor de Supabase, ejecuta una sola vez `supabase/schema.sql` y después `supabase/002_salir_renombrar_borrar.sql`.
3. `npm start` y escanea el QR con Expo Go.

## Comprobaciones

`npm test`, `npm run typecheck`, `npx expo lint`

## Estructura

- `src/lib/`: lógica (datos, sesión, cola sin conexión, fotos).
- `src/app/` y `src/components/`: pantallas, todavía sin diseño.
- `supabase/schema.sql`: tablas, permisos y funciones.

Las fotos de productos borrados se quedan en el almacenamiento.
