-- Mensajes de Coach a atleta (Módulo 9; Checo 2026-12-14)
-- Solo el coach aprobado (o el Admin General) escribe; el atleta no responde por la plataforma.
-- El mensaje llega por correo al correo registrado en el Pre-registro (el del tutor si es menor).
-- El coach nunca ve ese correo; deja en el mensaje su celular, otro correo u otro medio de contacto.
create table if not exists mensajes_coach (
  id bigint generated always as identity primary key,
  remitente_id uuid not null references usuarios (id),
  atleta_id uuid not null references atletas (id),
  texto text not null check (length(texto) between 10 and 1500),
  contacto text check (contacto is null or length(contacto) <= 200),
  correo_enviado boolean not null default false,
  creado_en timestamptz not null default now()
);
create index if not exists mensajes_coach_remitente on mensajes_coach (remitente_id, creado_en desc);
alter table mensajes_coach enable row level security;
create policy "general lee mensajes" on mensajes_coach for select using (es_admin_general());

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
