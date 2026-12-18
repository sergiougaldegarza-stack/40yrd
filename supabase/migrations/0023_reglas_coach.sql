-- Aceptación de las Reglas para Coaches (Parte V del documento legal v1.0). Una vez por versión,
-- antes de la primera descarga de Coach Data o el primer mensaje. Bitácora: coach, versión, texto, fecha y hora. Sin IP ni dispositivo (Checo y abogado, 2026-12-18).
create table if not exists aceptaciones_reglas_coach (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references usuarios (id) on delete cascade,
  version text not null,
  texto text not null,
  aceptado_en timestamptz not null default now(),
  unique (usuario_id, version)
);
alter table aceptaciones_reglas_coach enable row level security;
create policy "general lee aceptaciones coach" on aceptaciones_reglas_coach for select using (es_admin_general());
grant all on all tables in schema public to service_role;
