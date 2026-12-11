-- 0011 (Checo 2026-12-11, corrige 0010): el TOP 25 se ordena por la puntuación overall del
-- mejor Combine de cada atleta (sin importar la fecha); las estrellas solo se muestran.
-- Desempate: más pruebas en Excelente, menos pruebas sin dato, Combine más reciente.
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
       u.puntuacion, u.estrellas, u.num_nr, u.num_excelente, u.fecha, u.combine, u.id as evaluacion_id
from mejor u
join v_atletas_publicos a on a.id = u.atleta_id;

grant select on v_ranking to anon, authenticated;
