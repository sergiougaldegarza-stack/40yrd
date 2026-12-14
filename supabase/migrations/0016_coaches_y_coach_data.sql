-- Rol Coach y Coach Data (Checo 2026-12-14)
-- 1) El coach se registra, confirma su correo con un enlace, sube SOLO su credencial (escuela, universidad, prepa u organización) y queda
--    Pendiente hasta que el Admin General lo aprueba o rechaza. La credencial es privada: solo el General la ve.
-- 2) Coach Data: los coaches aprobados y el Admin General descargan en Excel los resultados de un Combine
--    publicado (solo atletas públicos con consentimiento, año de nacimiento, sin CURP ni fecha completa).
-- 3) Bitácora de descargas, por ser datos de menores; solo la ve el Admin General.

create table if not exists coaches (
  usuario_id uuid primary key references usuarios (id),
  nombre text not null,
  correo text not null,
  pais text not null default 'MX',
  ciudad text not null,
  organizacion text not null,              -- escuela, universidad, prepa, club u organización
  puesto text not null,                    -- Head Coach, Coordinador ofensivo, Coordinador defensivo, Coach de posición, Otro
  credencial_path text not null,           -- bucket privado "credenciales"
  consentimiento_version text not null,
  consentimiento_en timestamptz not null default now(),
  correo_confirmado_en timestamptz,        -- verificación por correo (Checo 2026-12-14)
  revisado_por uuid references usuarios (id),
  revisado_en timestamptz,
  motivo_rechazo text,
  creado_en timestamptz not null default now()
);
alter table coaches enable row level security;
create policy "general lee coaches" on coaches for select using (es_admin_general());
create policy "coach se lee" on coaches for select using (usuario_id = auth.uid());
-- Sin políticas de escritura: solo el servidor (service role) escribe.

create table if not exists descargas_coach_data (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references usuarios (id),
  rol rol_usuario not null,
  combine_id uuid not null references combines (id),
  num_atletas int not null,
  ip text,
  dispositivo text,
  creado_en timestamptz not null default now()
);
create index if not exists descargas_coach_data_fecha on descargas_coach_data (creado_en desc);
alter table descargas_coach_data enable row level security;
create policy "general lee descargas" on descargas_coach_data for select using (es_admin_general());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('credenciales', 'credenciales', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
