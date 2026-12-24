-- Talla de playera (Checo 2026-12-24): el atleta la escoge al inscribirse al Combine,
-- el día del Combine se marca la talla que realmente se llevó y queda el histórico y el stock.
alter table inscripciones add column if not exists talla_playera text check (talla_playera in ('CH','M','G','XL','2XL'));
alter table inscripciones add column if not exists talla_entregada text check (talla_entregada in ('CH','M','G','XL','2XL'));
alter table inscripciones add column if not exists playera_entregada_en timestamptz;

-- Playeras compradas para cada Combine, por talla: {"CH": 15, "M": 31, ...}. Sobrantes = compradas - entregadas.
alter table combines add column if not exists playeras_compradas jsonb not null default '{}'::jsonb;

-- Guía de medidas del proveedor actual (una sola fila). Cambia cuando cambia el proveedor.
create table if not exists guia_playeras (
  id int primary key default 1 check (id = 1),
  proveedor text,
  medidas jsonb not null default '{}'::jsonb, -- {"CH": {"pecho": "…", "largo": "…"}, ...}
  actualizado_en timestamptz not null default now(),
  actualizado_por uuid references usuarios (id)
);
insert into guia_playeras (id) values (1) on conflict do nothing;
alter table guia_playeras enable row level security;
create policy "guia_playeras lectura" on guia_playeras for select using (true);
create policy "guia_playeras admin" on guia_playeras for all using (es_admin()) with check (es_admin());
grant all on guia_playeras to service_role;
