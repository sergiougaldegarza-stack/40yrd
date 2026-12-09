-- Privacidad (Checo 2026-12-09): lo público nunca expone la fecha de nacimiento completa, solo el año.
drop view if exists v_ranking, v_medidas_publicas, v_resultados_publicos, v_evaluaciones_publicas, v_atletas_publicos cascade;

create or replace view v_atletas_publicos as
select a.id, a.folio_publico, a.nombre_completo,
       date_part('year', a.fecha_nacimiento)::int as anio_nacimiento,
       date_part('year', age(a.fecha_nacimiento))::int as edad,
       a.pais, a.ciudad, a.posicion_principal, a.posicion_secundaria,
       a.foto_path, l.nombre as liga, c.nombre as categoria, e.nombre as equipo,
       a.liga_id, a.categoria_id, a.equipo_id
from atletas a
left join ligas l on l.id = a.liga_id
left join categorias c on c.id = a.categoria_id
left join equipos e on e.id = a.equipo_id
where a.activo
  and a.consentimiento_path is not null
  and exists (select 1 from evaluaciones ev where ev.atleta_id = a.id and ev.estado = 'publicada');

create or replace view v_evaluaciones_publicas as
select ev.id, ev.atleta_id, ev.combine_id, co.nombre as combine, co.ciudad, co.fecha,
       ev.posicion, ev.puntuacion, ev.estrellas, ev.num_nr, ev.num_excelente, ev.completa,
       ev.publicada_en
from evaluaciones ev
join combines co on co.id = ev.combine_id
join v_atletas_publicos a on a.id = ev.atleta_id
where ev.estado = 'publicada';

create or replace view v_resultados_publicos as
select r.evaluacion_id, r.prueba_codigo, r.nr, r.mejor, r.carga_mejor, r.reps_mejor,
       r.estandar_valor, r.porcentaje, r.nivel, r.estandar_superado
from resultados r
join v_evaluaciones_publicas ev on ev.id = r.evaluacion_id;

create or replace view v_medidas_publicas as
select distinct on (f.atleta_id) f.atleta_id, f.estatura_pulg, f.peso_lb, f.brazo_pulg, f.mano_pulg, f.wingspan_pulg, f.creado_en
from fichas_combine f
join v_atletas_publicos a on a.id = f.atleta_id
where not f.previa
order by f.atleta_id, f.creado_en desc;

-- Ranking general: Combine más reciente publicado y completo de cada atleta.
create or replace view v_ranking as
with ultima as (
  select distinct on (ev.atleta_id) ev.*
  from v_evaluaciones_publicas ev
  where ev.completa
  order by ev.atleta_id, ev.fecha desc, ev.publicada_en desc
)
select row_number() over (
         order by u.puntuacion desc, u.num_excelente desc, u.num_nr asc, u.fecha desc, u.atleta_id
       )::int as lugar,
       u.atleta_id, a.folio_publico, a.nombre_completo, a.foto_path, a.pais, a.edad, a.anio_nacimiento,
       a.posicion_principal as posicion, a.liga, a.categoria, a.equipo,
       a.liga_id, a.categoria_id, a.equipo_id,
       u.puntuacion, u.estrellas, u.num_nr, u.num_excelente, u.fecha, u.combine, u.id as evaluacion_id
from ultima u
join v_atletas_publicos a on a.id = u.atleta_id;

grant select on v_atletas_publicos, v_evaluaciones_publicas, v_resultados_publicos,
  v_medidas_publicas, v_ranking to anon, authenticated;
