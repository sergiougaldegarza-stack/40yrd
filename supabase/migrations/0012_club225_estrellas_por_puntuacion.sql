-- 0012 (Checo 2026-12-11)
-- 1) Las estrellas dependen solo de la puntuación overall: 85/70/55/40. Ya no hay tope de 4 estrellas
--    por no levantar 225 lb; solo quien no hizo el Bench queda con máximo 4 estrellas.
-- 2) "Club 225": distintivo permanente de quien levantó 225 lb en un Combine publicado.

create or replace view v_evaluaciones_publicas as
select ev.id, ev.atleta_id, ev.combine_id, co.nombre as combine, co.ciudad, co.fecha,
       ev.posicion, ev.puntuacion, ev.estrellas, ev.num_nr, ev.num_excelente, ev.completa,
       ev.publicada_en, coalesce(ev.levanto_225, false) as levanto_225
from evaluaciones ev
join combines co on co.id = ev.combine_id
join v_atletas_publicos a on a.id = ev.atleta_id
where ev.estado = 'publicada';

create or replace view v_ranking as
with mejor as (
  select distinct on (ev.atleta_id) ev.*
  from v_evaluaciones_publicas ev
  where ev.completa
  order by ev.atleta_id, ev.puntuacion desc, ev.num_excelente desc, ev.num_nr asc,
           ev.fecha desc, ev.publicada_en desc
)
select row_number() over (
         order by u.puntuacion desc, u.num_excelente desc, u.num_nr asc, u.fecha desc, u.atleta_id
       )::int as lugar,
       u.atleta_id, a.folio_publico, a.nombre_completo, a.foto_path, a.pais, a.edad, a.anio_nacimiento,
       a.posicion_principal as posicion, a.liga, a.categoria, a.equipo,
       a.liga_id, a.categoria_id, a.equipo_id,
       u.puntuacion, u.estrellas, u.num_nr, u.num_excelente, u.fecha, u.combine, u.id as evaluacion_id,
       exists (select 1 from v_evaluaciones_publicas x where x.atleta_id = u.atleta_id and x.levanto_225) as club_225
from mejor u
join v_atletas_publicos a on a.id = u.atleta_id;

grant select on v_evaluaciones_publicas, v_ranking to anon, authenticated;

-- Recalcula las estrellas guardadas con la regla nueva.
update evaluaciones set estrellas =
  case when puntuacion >= 85 then case when bench_hecho is false then 4 else 5 end
       when puntuacion >= 70 then 4
       when puntuacion >= 55 then 3
       when puntuacion >= 40 then 2
       else 1 end
where puntuacion is not null;
