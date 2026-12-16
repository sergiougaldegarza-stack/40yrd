-- Revisión de seguridad (Checo 2026-12-16).
-- 1) CURP/pasaporte y fecha de nacimiento completa: solo el Admin General (decisión de Checo 2026-12-09).
--    La app ya lo respeta en pantalla, pero un Admin Combine podía leer la tabla atletas consultando
--    la base directamente con su sesión. La app lee y escribe atletas desde el servidor (llave secreta),
--    así que estos permisos solo afectan consultas directas a la base.
drop policy if exists "atleta ve el suyo" on atletas;
drop policy if exists "admin administra atletas" on atletas;
create policy "atleta ve el suyo" on atletas for select using (usuario_id = auth.uid() or es_admin_general());
create policy "general administra atletas" on atletas for all using (es_admin_general()) with check (es_admin_general());

-- 2) Índice para los frenos de intentos (claves del Field Record, registros y recuperación de contraseña).
create index if not exists auditoria_freno on auditoria (accion, ip, creado_en desc);
