-- 0014 Insignias Estándar NFL y Gold Standard (Checo 2026-12-11)
-- Una insignia por prueba (40 yd, 20 yd Shuttle, Broad Jump, Vertical Jump) cuando la mejor marca de un
-- Combine publicado es igual o mejor que el extremo más débil del rango promedio NFL de su posición
-- (en 40 yd la tabla trae un solo valor). Bench = Insignia 225 (levantó 225 lb al menos una vez).
-- Son permanentes: cuenta el primer Combine publicado en que se lograron. Con las 5 = Gold Standard.

create or replace view v_insignias as
with marcas as (
  select ev.atleta_id, r.prueba_codigo, r.mejor, ev.combine, ev.fecha, p.menor_es_mejor,
         case when p.menor_es_mejor
              then greatest(coalesce(e.rango_bajo, e.valor_100), coalesce(e.rango_alto, e.valor_100))
              else least(coalesce(e.rango_bajo, e.valor_100), coalesce(e.rango_alto, e.valor_100)) end as umbral
  from resultados r
  join v_evaluaciones_publicas ev on ev.id = r.evaluacion_id
  join estandares e on e.id = r.estandar_id
  join pruebas p on p.codigo = r.prueba_codigo
  where r.prueba_codigo in ('40Y_DASH', '20Y_SHUTTLE', 'BROAD_JUMP', 'VERTICAL_JUMP')
    and not r.nr and r.mejor is not null
),
pruebas_ganadas as (
  select distinct on (atleta_id, prueba_codigo) atleta_id, prueba_codigo, mejor, umbral, combine, fecha
  from marcas
  where (menor_es_mejor and mejor <= umbral) or (not menor_es_mejor and mejor >= umbral)
  order by atleta_id, prueba_codigo, fecha asc
),
bench as (
  select distinct on (atleta_id) atleta_id, 'BENCH_PRESS'::text as prueba_codigo, 225::numeric as mejor,
         225::numeric as umbral, combine, fecha
  from v_evaluaciones_publicas
  where levanto_225
  order by atleta_id, fecha asc
)
select * from pruebas_ganadas
union all
select * from bench;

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
       exists (select 1 from v_evaluaciones_publicas x where x.atleta_id = u.atleta_id and x.levanto_225) as club_225,
       (select count(*) from v_insignias i where i.atleta_id = u.atleta_id) = 5 as gold_standard
from mejor u
join v_atletas_publicos a on a.id = u.atleta_id;

grant select on v_insignias, v_ranking to anon, authenticated;
