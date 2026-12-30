-- Football IQ: avance y Score en la cuenta de cada usuario (Checo 2026-12-30, "Hazlo").
-- Cada quien lee solo lo suyo. Nadie escribe desde el navegador: solo el servidor (llave secreta),
-- que califica la evaluación, mide el tiempo y calcula el Score.

create table if not exists fiq_avance (
  usuario_id uuid not null references usuarios (id) on delete cascade,
  posicion text not null,
  hechas text[] not null default '{}',          -- lecciones terminadas
  usadas jsonb not null default '{}'::jsonb,    -- {"Infantil": ["INF-01", ...]} preguntas del último intento
  actualizado_en timestamptz not null default now(),
  primary key (usuario_id, posicion)
);

create table if not exists fiq_niveles (
  usuario_id uuid not null references usuarios (id) on delete cascade,
  posicion text not null,
  nivel text not null check (nivel in ('Infantil', 'Juvenil', 'College', 'PRO')),
  acreditado boolean not null default false,
  acreditado_en timestamptz,
  traido_del_aparato boolean not null default false, -- acreditado antes de iniciar sesión: abre el nivel, no da puntos
  mejor numeric not null default 0,   -- mejor % de aciertos (0 a 1), calificado en el servidor
  puntos numeric not null default 0,  -- mejor Score del nivel, calificado en el servidor
  intentos int not null default 0,
  primary key (usuario_id, posicion, nivel)
);

-- Intento en curso: las preguntas y el reloj viven aquí, no en el navegador.
create table if not exists fiq_intentos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references usuarios (id) on delete cascade,
  posicion text not null,
  nivel text not null,
  preguntas jsonb not null,  -- [{id, opciones, mostrada_en, elegida, ok, seg}]
  creado_en timestamptz not null default now(),
  terminado_en timestamptz,
  aciertos int,
  rapidez numeric,
  puntos numeric
);
create index if not exists fiq_intentos_usuario on fiq_intentos (usuario_id, creado_en desc);

alter table fiq_avance enable row level security;
alter table fiq_niveles enable row level security;
alter table fiq_intentos enable row level security;
create policy "fiq_avance propio" on fiq_avance for select using (usuario_id = auth.uid() or es_admin());
create policy "fiq_niveles propio" on fiq_niveles for select using (usuario_id = auth.uid() or es_admin());
create policy "fiq_intentos propio" on fiq_intentos for select using (usuario_id = auth.uid() or es_admin());
grant all on fiq_avance, fiq_niveles, fiq_intentos to service_role;
