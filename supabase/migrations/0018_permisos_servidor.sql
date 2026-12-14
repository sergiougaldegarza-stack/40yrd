-- El servidor (llave secreta / service_role) necesita permisos sobre las tablas y vistas nuevas
-- (coaches, descargas_coach_data, mensajes_coach). Igual que en 0001. Aplicada a mano el 2026-12-14.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
