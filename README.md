# 40 YRD

Plataforma web para mostrar el talento de jugadores de football americano en México.
La especificación completa es el Maestro General v1.3 (carpeta del proyecto `maestro/`).

## En línea
- Sitio: https://40yrd.mx (www.40yrd.mx redirige aquí)
- Cada push a `main` se publica solo en Vercel
- Correos: Resend con el dominio 40yrd.mx (remitente no-responder@40yrd.mx)

## Tecnología
- Next.js (páginas y servidor), publicado en Vercel
- Supabase: base de datos Postgres, cuentas de usuario y archivos (fotos y hojas de consentimiento)

## Estructura
- `src/lib/scoring.ts`: reglas de puntuación, niveles, estrellas y Bench Press (Módulos 2 y 4), con pruebas en `scoring.test.ts`
- `supabase/migrations/`: esquema de base de datos y seguridad por rol
- `supabase/seed.sql`: datos base (posiciones, pruebas, divisiones de Bench, ligas, categorías, equipos y los 70 estándares oficiales). Se genera con `scripts/generar_seed.py`

## Comandos
- `npm run dev`: abre la app en tu computadora
- `npx vitest run`: corre las pruebas del cálculo
