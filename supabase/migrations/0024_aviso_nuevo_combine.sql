-- Correo "Aviso de nuevo Combine" (M11 sección 2.2, Checo 2026-12-16).
-- Se manda una sola vez por Combine a todos los atletas registrados que aceptaron recibir avisos.
alter table combines add column if not exists aviso_enviado_en timestamptz;
alter table combines add column if not exists aviso_enviado_n int;
alter table combines add column if not exists aviso_enviado_por uuid references usuarios (id);
