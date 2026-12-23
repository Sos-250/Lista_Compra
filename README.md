# Lista de la compra

App compartida (Expo / React Native) con Supabase.

## Arrancar

1. Crea `.env.local` a partir de `.env.example`.
2. En el SQL Editor de Supabase, ejecuta una sola vez `supabase/schema.sql` después `002_salir_renombrar_borrar.sql` y después `003_solo_con_invitacion.sql`.
3. `npm start` y escanea el QR con Expo Go.

## Publicar

`npm run deploy` compila la web y la sube a la rama `gh-pages`.

## Comprobaciones

`npm test`, `npm run typecheck`, `npx expo lint`

## Estructura

- `src/lib/`: lógica (datos, sesión, cola sin conexión, fotos).
- `src/app/` y `src/components/`: pantallas.
- `supabase/schema.sql`: tablas, permisos y funciones.

Las fotos de productos borrados se quedan en el almacenamiento.
