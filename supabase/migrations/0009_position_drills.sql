-- Position Drills (Checo 2026-12-10): calificación del coach de posición, de 1 a 5 estrellas por drill,
-- aparte de la puntuación del Combine (no cuenta en puntuación, estrellas generales ni rankings).
-- Se carga con el formato de Position Drills; flujo Borrador → Enviada → Publicada (solo el Admin General publica).
create table if not exists drills_evaluaciones (
  id uuid primary key default gen_random_uuid(),
  combine_id uuid not null references combines (id),
  atleta_id uuid not null references atletas (id),
  folio_atleta int,
  grupo text not null,                       -- hoja del formato: DB, LB, DL, QB, RB-FB, WR, TE, OL
  calificaciones jsonb not null,             -- [{"drill": "...", "nivel": 1..5 | null}] en el orden del formato
  drills_total smallint not null,
  drills_marcados smallint not null,
  promedio numeric(3,1) check (promedio between 1 and 5),
  estrellas smallint check (estrellas between 1 and 5),
  coach text,                                -- uso interno
  observaciones text,                        -- uso interno
  estado estado_evaluacion not null default 'borrador',
  cargada_por uuid references usuarios (id),
  cargada_en timestamptz not null default now(),
  enviada_por uuid references usuarios (id),
  enviada_en timestamptz,
  publicada_por uuid references usuarios (id),
  publicada_en timestamptz,
  unique (combine_id, atleta_id)
);
create index if not exists drills_evaluaciones_atleta on drills_evaluaciones (atleta_id);
alter table drills_evaluaciones enable row level security;
create policy "admin lee drills" on drills_evaluaciones for select using (es_admin());
-- Sin políticas de escritura: solo el servidor (service role) escribe.

-- Igual que las evaluaciones: Publicada no se edita; Enviada solo pasa a Publicada; solo el General publica.
create or replace function proteger_drills() returns trigger
language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.estado <> 'borrador' then raise exception 'Solo se borra una calificación de drills en Borrador'; end if;
    return old;
  end if;
  if new.estado = 'publicada' and old.estado <> 'publicada' then
    if old.estado <> 'enviada' then raise exception 'Solo se publica una calificación Enviada a publicación'; end if;
    if auth.uid() is not null and not es_admin_general() then raise exception 'Solo el Administrador General puede publicar'; end if;
  end if;
  if old.estado = 'publicada' then
    raise exception 'Una calificación de drills publicada no se puede editar';
  elsif old.estado = 'enviada' and new.estado not in ('enviada', 'publicada') then
    raise exception 'Una calificación enviada solo puede publicarse';
  elsif old.estado = 'enviada' and (new.calificaciones, new.promedio) is distinct from (old.calificaciones, old.promedio) then
    raise exception 'Una calificación enviada no se puede cambiar';
  end if;
  return new;
end $$;
drop trigger if exists drills_proteger on drills_evaluaciones;
create trigger drills_proteger before update or delete on drills_evaluaciones
  for each row execute function proteger_drills();

-- Vista pública: solo calificaciones publicadas de atletas públicos.
create or replace view v_drills_publicos as
select d.atleta_id, d.combine_id, co.nombre as combine, co.ciudad, co.fecha, d.grupo,
       d.calificaciones, d.drills_total, d.drills_marcados, d.promedio, d.estrellas, d.publicada_en
from drills_evaluaciones d
join combines co on co.id = d.combine_id
join v_atletas_publicos a on a.id = d.atleta_id
where d.estado = 'publicada';
grant select on v_drills_publicos to anon, authenticated;
