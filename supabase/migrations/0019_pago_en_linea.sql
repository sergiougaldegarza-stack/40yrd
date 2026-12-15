-- Pago en línea con Mercado Pago (Checkout Pro).
-- Nunca se guardan datos de tarjeta: solo el número de pago, monto, método y estado que reporta Mercado Pago.

-- Inscripción en línea por Combine
alter table combines add column if not exists inscripciones_abiertas boolean not null default false;
alter table combines add column if not exists inscripcion_cierra date;           -- vacío = 7 días antes del evento
alter table combines add column if not exists equipo_sede_id bigint references equipos (id);
alter table combines add column if not exists descuento_sede_pct numeric(5,2) not null default 20 check (descuento_sede_pct between 0 and 100);

-- Lista previa de jugadores que entrega el equipo sede (CURP o pasaporte)
create table if not exists combine_lista_sede (
  combine_id uuid not null references combines (id) on delete cascade,
  numero_documento text not null,
  nombre text,
  creado_en timestamptz not null default now(),
  primary key (combine_id, numero_documento)
);
alter table combine_lista_sede enable row level security;
create policy "lista sede admin" on combine_lista_sede for select using (es_admin_general());

-- Precio que se cobró en cada inscripción
alter table inscripciones add column if not exists precio_aplicado numeric(10,2);
alter table inscripciones add column if not exists descuento_sede boolean not null default false;

-- Intentos y pagos de Mercado Pago
create table if not exists pagos (
  id uuid primary key default gen_random_uuid(),
  inscripcion_id uuid not null references inscripciones (id) on delete cascade,
  preferencia_id text,
  mp_pago_id text unique,
  estado text not null default 'creado',        -- creado | approved | pending | in_process | rejected | cancelled | refunded | charged_back
  estado_detalle text,
  metodo text,                                  -- credit_card, debit_card, ticket (OXXO y tiendas), bank_transfer (SPEI), account_money
  medio text,                                   -- p. ej. visa, oxxo, spei
  monto numeric(10,2),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists pagos_inscripcion on pagos (inscripcion_id);
alter table pagos enable row level security;
create policy "pagos admin" on pagos for select using (es_admin());

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
