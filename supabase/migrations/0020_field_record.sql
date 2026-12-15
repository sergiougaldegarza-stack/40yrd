-- Field Record (Checo 2026-12-14): captura en sitio por estación con tabletas.
-- Cada captura se ve al momento en la app (sin etiqueta). El Admin puede corregir mientras tanto;
-- al Publicar se cierra y ya no se modifica nada (mismo candado de siempre).

alter table combines add column if not exists field_record boolean not null default false;   -- resultados en vivo
alter table combines add column if not exists field_codigo text;                              -- código del día
alter table combines add column if not exists field_codigo_fecha date;                        -- día en que se generó

-- Bitácora de cada envío desde una estación (lo que se capturó, tal cual)
create table if not exists field_capturas (
  id bigint generated always as identity primary key,
  combine_id uuid not null references combines (id) on delete cascade,
  atleta_id uuid not null references atletas (id),
  estacion text not null,
  datos jsonb not null,
  ip text,
  dispositivo text,
  creado_en timestamptz not null default now()
);
create index if not exists field_capturas_atleta on field_capturas (combine_id, atleta_id, estacion, creado_en desc);
alter table field_capturas enable row level security;
create policy "field capturas admin" on field_capturas for select using (es_admin());

-- Visible al público: publicada, o capturada en un Combine con Field Record activo (aún sin cerrar).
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
  and (a.consentimiento_path is not null
       or exists (select 1 from consentimientos k where k.atleta_id = a.id and k.tipo = 'aviso_privacidad' and k.revocado_en is null))
  and exists (select 1 from evaluaciones ev join combines co on co.id = ev.combine_id
              where ev.atleta_id = a.id and (ev.estado = 'publicada' or co.field_record));

create or replace view v_evaluaciones_publicas as
select ev.id, ev.atleta_id, ev.combine_id, co.nombre as combine, co.ciudad, co.fecha,
       ev.posicion, ev.puntuacion, ev.estrellas, ev.num_nr, ev.num_excelente, ev.completa,
       ev.publicada_en, coalesce(ev.levanto_225, false) as levanto_225,
       ev.estado = 'publicada' as oficial
from evaluaciones ev
join combines co on co.id = ev.combine_id
join v_atletas_publicos a on a.id = ev.atleta_id
where ev.estado = 'publicada' or co.field_record;

-- TOP 25, ranking e insignias solo con Resultados Oficiales (Publicar), no con capturas en vivo (Checo 2026-12-14).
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
  where ev.oficial and r.prueba_codigo in ('40Y_DASH', '20Y_SHUTTLE', 'BROAD_JUMP', 'VERTICAL_JUMP')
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
  where levanto_225 and oficial
  order by atleta_id, fecha asc
)
select * from pruebas_ganadas
union all
select * from bench;

create or replace view v_ranking as
with mejor as (
  select distinct on (ev.atleta_id) ev.*
  from v_evaluaciones_publicas ev
  where ev.completa and ev.oficial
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
       exists (select 1 from v_evaluaciones_publicas x where x.atleta_id = u.atleta_id and x.levanto_225 and x.oficial) as club_225,
       (select count(*) from v_insignias i where i.atleta_id = u.atleta_id) = 5 as gold_standard
from mejor u
join v_atletas_publicos a on a.id = u.atleta_id;

grant select on v_insignias, v_ranking to anon, authenticated;

-- Correo "Resultados Oficiales" (una vez por evaluación, al publicar)
alter table evaluaciones add column if not exists resultados_correo_en timestamptz;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
