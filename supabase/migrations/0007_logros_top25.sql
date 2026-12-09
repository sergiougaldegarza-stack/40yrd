-- Talent Card (Checo 2026-12-09): al publicar un Combine se guarda quién entró al TOP 25 y con qué Combine.
-- El registro no cambia: la tarjeta de esa evaluación queda holográfica para siempre.
create table if not exists logros_top25 (
  id uuid primary key default gen_random_uuid(),
  atleta_id uuid not null references atletas(id),
  evaluacion_id uuid not null references evaluaciones(id),
  combine_id uuid not null references combines(id),
  lugar int not null check (lugar between 1 and 25),
  logrado_en timestamptz not null default now(),
  unique (evaluacion_id)
);
create index if not exists logros_top25_atleta on logros_top25 (atleta_id);
alter table logros_top25 enable row level security;
create policy "admin lee logros" on logros_top25 for select using (es_admin());
-- Sin políticas de escritura: solo la función de abajo (servidor) inserta; nadie edita ni borra.

-- Registra a quienes están hoy en el TOP 25 con la evaluación que les dio el lugar (si ya existe, no cambia).
create or replace function registrar_top25() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into logros_top25 (atleta_id, evaluacion_id, combine_id, lugar)
  select r.atleta_id, r.evaluacion_id, ev.combine_id, r.lugar
  from v_ranking r join evaluaciones ev on ev.id = r.evaluacion_id
  where r.lugar <= 25
  on conflict (evaluacion_id) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function registrar_top25() from public, anon, authenticated;
grant execute on function registrar_top25() to service_role;

-- Vista pública: logros de atletas públicos, con el Combine donde lo logró.
create or replace view v_logros_top25 as
select l.atleta_id, l.evaluacion_id, l.lugar, l.logrado_en, co.nombre as combine, co.ciudad, co.fecha
from logros_top25 l
join combines co on co.id = l.combine_id
join v_atletas_publicos a on a.id = l.atleta_id;
grant select on v_logros_top25 to anon, authenticated;

-- Atletas que ya están hoy en el TOP 25 (datos actuales) quedan registrados.
select registrar_top25();
