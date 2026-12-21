# Respaldo de la base de datos 40 YRD

Cada noche (3:00 a. m. del centro de México) GitHub Actions saca una copia completa de la base de Supabase,
la cifra con `RESPALDO_PASSPHRASE` y la guarda 30 días como artifact en la pestaña **Actions → Respaldo de la base de datos**.
Incluye las tablas de la app (`public`), las cuentas de acceso (`auth`) y el índice de archivos (`storage`).
**No incluye los archivos** (fotos, credenciales, comprobantes): esos viven en Supabase Storage.

El respaldo tiene CURP y datos de menores: solo se descarga para restaurar y se borra de la computadora después.

## Restaurar (lo hace Claude o un técnico, con Checo presente)
1. Descargar el artifact del día en Actions y descomprimir el .zip.
2. Descifrar: `gpg --decrypt respaldo-40yrd-AAAA-MM-DD.dump.gpg > respaldo.dump` (pide la contraseña).
3. Ver qué trae: `pg_restore --list respaldo.dump`.
4. Restaurar en un proyecto de Supabase **nuevo o vacío** (nunca encima de producción sin revisar):
   `pg_restore --no-owner --no-privileges --data-only -d "<cadena de conexión del proyecto destino>" respaldo.dump`
   después de aplicar las migraciones de `supabase/migrations/`. Para una sola tabla: `-t nombre_tabla`.
