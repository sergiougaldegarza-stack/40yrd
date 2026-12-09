-- 40 YRD · Esquema inicial (Maestro General v1.3)
-- Primera entrega: cuentas y roles, catálogos, atletas (Pre-registro y Ficha Combine),
-- pruebas y estándares, Combines, evaluaciones (Borrador → Enviada → Publicada),
-- ranking y auditoría. Nada se borra físicamente: se desactiva.

create extension if not exists pgcrypto;

-- ============================================================ Tipos
create type rol_usuario as enum ('admin_general', 'admin_combine', 'atleta', 'coach');
create type estado_cuenta as enum ('pendiente', 'activo', 'rechazado', 'suspendido', 'desactivado');
create type tipo_documento as enum ('CURP', 'PASAPORTE');
create type tipo_correo as enum ('Atleta', 'Padre', 'Madre', 'Tutor');
create type estado_evaluacion as enum ('borrador', 'enviada', 'publicada');
create type area_prueba as enum ('Velocidad', 'Agilidad', 'Fuerza', 'Potencia');
create type tipo_combine as enum ('Propio', 'Por invitación');
create type estado_pago as enum ('Pendiente', 'Por validar', 'Pagado', 'Reembolsado', 'Perdido');
create type nivel_prueba as enum ('Excelente', 'Normal', 'Bajo', 'NR');

-- ============================================================ Usuarios
-- Un renglón por cuenta de Supabase Auth. El atleta entra con su documento:
-- su correo de acceso en Auth es interno (documento@atleta.40yrd) porque los
-- hermanos pueden compartir el correo del tutor.
create table usuarios (
  id uuid primary key references auth.users (id),
  rol rol_usuario not null,
  estado estado_cuenta not null default 'activo',
  nombre text not null,
  correo_contacto text not null,
  debe_cambiar_contrasena boolean not null default false,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table cambios_estado_cuenta (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references usuarios (id),
  estado_anterior estado_cuenta,
  estado_nuevo estado_cuenta not null,
  motivo text,
  responsable_id uuid references usuarios (id),
  creado_en timestamptz not null default now()
);

-- Funciones de apoyo para la seguridad por renglón (RLS)
create or replace function rol_actual() returns rol_usuario
language sql stable security definer set search_path = public as $$
  select rol from usuarios where id = auth.uid() and estado = 'activo'
$$;
create or replace function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(rol_actual() in ('admin_general', 'admin_combine'), false)
$$;
create or replace function es_admin_general() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(rol_actual() = 'admin_general', false)
$$;

-- ============================================================ Catálogos
create table ligas (
  id bigint generated always as identity primary key,
  nombre text not null unique,
  aprobada boolean not null default false,
  propuesta_por uuid references usuarios (id),
  creado_en timestamptz not null default now()
);
create table categorias (
  id bigint generated always as identity primary key,
  liga_id bigint not null references ligas (id),
  nombre text not null,
  orden int not null default 0,
  aprobada boolean not null default true,
  unique (liga_id, nombre)
);
create table equipos (
  id bigint generated always as identity primary key,
  liga_id bigint not null references ligas (id),
  nombre text not null,
  ciudad text,
  aprobado boolean not null default false,
  propuesto_por uuid references usuarios (id),
  creado_en timestamptz not null default now(),
  unique (liga_id, nombre)
);
create table posiciones (
  codigo text primary key,
  nombre text not null,
  grupo_estandar text not null, -- OL_* usan OL; DB usa CB
  orden int not null
);

-- ============================================================ Pruebas y estándares
create table pruebas (
  codigo text primary key,
  nombre text not null,
  area area_prueba not null,
  unidad text not null,
  menor_es_mejor boolean not null,
  intentos int not null default 2,
  version int not null default 1,
  activa boolean not null default true,
  que_mide text,
  como_se_ejecuta text,
  tecnica text,
  orden int not null
);

create table estandares (
  id bigint generated always as identity primary key,
  grupo_posicion text not null,      -- QB, RB, WR, TE, OL, DE, DT, LB, CB, S
  prueba_codigo text not null references pruebas (codigo),
  rango_bajo numeric(8,3),
  rango_alto numeric(8,3),
  valor_100 numeric(8,3) not null,   -- único valor con el que se puntúa
  record_valor numeric(8,3),         -- solo referencial (Récords Históricos)
  record_atleta text,
  record_anio int,
  fuente text not null default 'Combine NFL',
  version int not null default 1,
  activo boolean not null default true,
  vigente_desde timestamptz not null default now(),
  creado_por uuid references usuarios (id)
);
create unique index estandar_activo_unico on estandares (grupo_posicion, prueba_codigo) where activo;

create table divisiones_bench (
  division text primary key,
  peso_mas_de numeric(6,2) not null,
  carga_min int not null,
  carga_max int not null,
  carga_ref int not null
);

-- ============================================================ Atletas
create table atletas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid unique references usuarios (id),
  folio_publico text unique,                       -- para URL pública corta
  nombre_completo text not null check (char_length(nombre_completo) <= 150),
  tipo_documento tipo_documento not null,
  numero_documento text not null unique,
  fecha_nacimiento date not null check (fecha_nacimiento <= current_date),
  pais char(2) not null default 'MX',
  ciudad text,
  liga_id bigint references ligas (id),
  categoria_id bigint references categorias (id),
  equipo_id bigint references equipos (id),
  posicion_principal text not null references posiciones (codigo),
  posicion_secundaria text references posiciones (codigo),
  correo text not null,
  tipo_correo tipo_correo not null,
  tutor_nombre text,
  tutor_relacion text,
  tutor_curp text,
  tutor_correo text,
  foto_path text,
  activo boolean not null default true,
  consentimiento_path text,             -- hoja firmada digitalizada (Storage privado)
  consentimiento_cargado_en timestamptz,
  consentimiento_cargado_por uuid references usuarios (id),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  check (posicion_secundaria is null or posicion_secundaria <> posicion_principal),
  check (tipo_documento <> 'CURP' or numero_documento ~ '^[A-Z0-9]{18}$'),
  check (tipo_correo = 'Atleta' or tutor_nombre is not null)
);

-- Historial de liga, categoría, equipo y posición (con fecha de inicio y fin)
create table historial_atleta (
  id bigint generated always as identity primary key,
  atleta_id uuid not null references atletas (id),
  liga_id bigint, categoria_id bigint, equipo_id bigint,
  posicion_principal text, posicion_secundaria text,
  desde timestamptz not null default now(),
  hasta timestamptz,
  cambiado_por uuid
);

create or replace function registrar_historial_atleta() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or
     (new.liga_id, new.categoria_id, new.equipo_id, new.posicion_principal, new.posicion_secundaria)
       is distinct from
     (old.liga_id, old.categoria_id, old.equipo_id, old.posicion_principal, old.posicion_secundaria) then
    update historial_atleta set hasta = now() where atleta_id = new.id and hasta is null;
    insert into historial_atleta (atleta_id, liga_id, categoria_id, equipo_id, posicion_principal, posicion_secundaria, cambiado_por)
    values (new.id, new.liga_id, new.categoria_id, new.equipo_id, new.posicion_principal, new.posicion_secundaria, auth.uid());
  end if;
  return null;
end $$;
create trigger atletas_historial after insert or update on atletas
  for each row execute function registrar_historial_atleta();

create or replace function tocar_actualizado() returns trigger language plpgsql as $$
begin new.actualizado_en := now(); return new; end $$;
create trigger atletas_actualizado before update on atletas
  for each row execute function tocar_actualizado();
create trigger usuarios_actualizado before update on usuarios
  for each row execute function tocar_actualizado();

create table consentimientos (
  id bigint generated always as identity primary key,
  atleta_id uuid not null references atletas (id),
  tipo text not null,   -- terminos, aviso_privacidad, cookies, uso_imagen, compartir_coaches, autorizacion_tutor, comunicaciones
  version text not null,
  otorgado_por text not null,
  relacion text not null,
  otorgado_en timestamptz not null default now(),
  revocado_en timestamptz
);

-- ============================================================ Combines
create table combines (
  id uuid primary key default gen_random_uuid(),
  folio text not null unique,
  nombre text not null,
  tipo tipo_combine not null default 'Propio',
  ciudad text not null,
  sede text not null,
  fecha date not null,
  hora_inicio time,
  cupo int,
  cupo_en_sitio int,
  precio numeric(10,2),
  invita text,
  admin_combine_id uuid references usuarios (id),
  publicado boolean not null default false,
  creado_por uuid references usuarios (id),
  creado_en timestamptz not null default now()
);

create table inscripciones (
  id uuid primary key default gen_random_uuid(),
  combine_id uuid not null references combines (id),
  atleta_id uuid not null references atletas (id),
  folio_atleta int not null,
  estado_pago estado_pago not null default 'Pendiente',
  creado_en timestamptz not null default now(),
  unique (combine_id, atleta_id),
  unique (combine_id, folio_atleta)
);

-- ============================================================ Ficha Combine
create table fichas_combine (
  id uuid primary key default gen_random_uuid(),
  atleta_id uuid not null references atletas (id),
  combine_id uuid references combines (id),
  estatura_pulg numeric(6,2) not null check (estatura_pulg > 0),
  peso_lb numeric(6,2) not null check (peso_lb > 0),
  brazo_pulg numeric(6,2) check (brazo_pulg > 0),
  mano_pulg numeric(6,2) check (mano_pulg > 0),
  wingspan_pulg numeric(6,2) check (wingspan_pulg > 0),
  previa boolean not null default false, -- venía en la carga CSV; se confirma en el Combine
  capturo_id uuid references usuarios (id),
  creado_en timestamptz not null default now()
);

create unique index ficha_por_combine on fichas_combine (atleta_id, combine_id) where combine_id is not null;

-- ============================================================ Evaluaciones
create table evaluaciones (
  id uuid primary key default gen_random_uuid(),
  atleta_id uuid not null references atletas (id),
  combine_id uuid not null references combines (id),
  ficha_id uuid references fichas_combine (id),
  estado estado_evaluacion not null default 'borrador',
  -- Foto del atleta en ese momento
  posicion text not null references posiciones (codigo),
  liga_id bigint, categoria_id bigint, equipo_id bigint,
  peso_lb numeric(6,2),
  -- Resultado calculado (se recalcula si cambia el estándar o la posición)
  puntuacion numeric(6,2),
  estrellas int check (estrellas between 1 and 5),
  num_nr int,
  num_excelente int,
  completa boolean not null default false,
  bench_hecho boolean,
  levanto_225 boolean,
  -- Revisión de la captura (plantilla): LISTO, LISTO CON AVISOS o REVISAR
  estado_captura text,
  alertas text[] not null default '{}',
  confirmados text[] not null default '{}', -- pruebas confirmadas con el evaluador
  folio_atleta int,
  -- Uso interno
  evaluador text,
  observaciones text,
  cargada_por uuid references usuarios (id),
  cargada_en timestamptz not null default now(),
  enviada_por uuid references usuarios (id),
  enviada_en timestamptz,
  publicada_por uuid references usuarios (id),
  publicada_en timestamptz,
  unique (atleta_id, combine_id)
);

create table resultados (
  id bigint generated always as identity primary key,
  evaluacion_id uuid not null references evaluaciones (id),
  prueba_codigo text not null references pruebas (codigo),
  prueba_version int not null,
  intento1 text, intento2 text,      -- número, F o NR, tal como se capturó
  bench_carga1 text, bench_reps1 text,
  bench_carga2 text, bench_reps2 text,
  nr boolean not null default false,
  faltante boolean not null default false,
  mejor numeric(8,2),                -- s, pulgadas o repeticiones equivalentes
  division text, carga_ref int, carga_mejor numeric(6,2), reps_mejor int,
  estandar_id bigint references estandares (id),
  estandar_valor numeric(8,3),
  porcentaje numeric(6,2),
  nivel nivel_prueba,
  estandar_superado boolean not null default false,
  observaciones text,                -- interno
  unique (evaluacion_id, prueba_codigo)
);

-- Publicada = bloqueada. Enviada = solo puede pasar a publicada.
create or replace function proteger_evaluacion() returns trigger
language plpgsql as $$
begin
  -- Solo el Administrador General publica (Módulo 5)
  if new.estado = 'publicada' and old.estado <> 'publicada' then
    if old.estado <> 'enviada' then
      raise exception 'Solo se publica una evaluación Enviada a publicación';
    end if;
    if auth.uid() is not null and not es_admin_general() then
      raise exception 'Solo el Administrador General puede publicar';
    end if;
  end if;
  if old.estado = 'publicada' then
    -- Solo se permite recalcular puntuación (cambio de estándar o de posición)
    if (new.estado, new.atleta_id, new.combine_id, new.ficha_id, new.publicada_en)
       is distinct from (old.estado, old.atleta_id, old.combine_id, old.ficha_id, old.publicada_en)
       and current_setting('app.recalculo', true) is distinct from 'si' then
      raise exception 'Una evaluación publicada no se puede editar';
    end if;
  elsif old.estado = 'enviada' and new.estado not in ('enviada', 'publicada') then
    raise exception 'Una evaluación enviada solo puede publicarse';
  end if;
  return new;
end $$;
create trigger evaluaciones_proteger before update on evaluaciones
  for each row execute function proteger_evaluacion();

create or replace function proteger_resultado() returns trigger
language plpgsql as $$
declare e estado_evaluacion;
begin
  select estado into e from evaluaciones where id = coalesce(new.evaluacion_id, old.evaluacion_id);
  if e <> 'borrador' and current_setting('app.recalculo', true) is distinct from 'si' then
    raise exception 'Solo se pueden cambiar resultados en Borrador';
  end if;
  return coalesce(new, old);
end $$;
create trigger resultados_proteger before update or delete on resultados
  for each row execute function proteger_resultado();

-- ============================================================ Auditoría
create table auditoria (
  id bigint generated always as identity primary key,
  usuario_id uuid,
  accion text not null,
  tabla text,
  registro_id text,
  antes jsonb,
  despues jsonb,
  motivo text,
  ip text,
  dispositivo text,
  resultado text default 'ok',
  creado_en timestamptz not null default now()
);

-- ============================================================ Vistas públicas
-- Perfil completo = activo + consentimiento + al menos una evaluación publicada.
-- Estas vistas solo exponen datos que pueden ser públicos (nunca documento,
-- correos ni datos del tutor) y se leen sin iniciar sesión.
create or replace view v_atletas_publicos as
select a.id, a.folio_publico, a.nombre_completo, a.fecha_nacimiento,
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
       u.atleta_id, a.folio_publico, a.nombre_completo, a.foto_path, a.pais, a.edad,
       a.posicion_principal as posicion, a.liga, a.categoria, a.equipo,
       a.liga_id, a.categoria_id, a.equipo_id,
       u.puntuacion, u.estrellas, u.num_nr, u.num_excelente, u.fecha, u.combine, u.id as evaluacion_id
from ultima u
join v_atletas_publicos a on a.id = u.atleta_id;

create or replace view v_records_historicos as
select s.grupo_posicion, p.codigo as prueba_codigo, p.nombre as prueba, p.area, p.unidad, p.orden,
       s.record_valor, s.record_atleta, s.record_anio, s.valor_100
from estandares s join pruebas p on p.codigo = s.prueba_codigo
where s.activo;

grant select on v_atletas_publicos, v_evaluaciones_publicas, v_resultados_publicos,
  v_medidas_publicas, v_ranking, v_records_historicos to anon, authenticated;

-- ============================================================ Seguridad por renglón
alter table usuarios enable row level security;
alter table cambios_estado_cuenta enable row level security;
alter table ligas enable row level security;
alter table categorias enable row level security;
alter table equipos enable row level security;
alter table posiciones enable row level security;
alter table pruebas enable row level security;
alter table estandares enable row level security;
alter table divisiones_bench enable row level security;
alter table atletas enable row level security;
alter table historial_atleta enable row level security;
alter table consentimientos enable row level security;
alter table combines enable row level security;
alter table inscripciones enable row level security;
alter table fichas_combine enable row level security;
alter table evaluaciones enable row level security;
alter table resultados enable row level security;
alter table auditoria enable row level security;

-- Catálogos: lectura pública; escritura de Administradores
create policy "catalogos lectura" on ligas for select using (aprobada or es_admin());
create policy "catalogos lectura" on categorias for select using (true);
create policy "catalogos lectura" on equipos for select using (aprobado or es_admin() or propuesto_por = auth.uid());
create policy "catalogos lectura" on posiciones for select using (true);
create policy "catalogos lectura" on pruebas for select using (true);
create policy "catalogos lectura" on estandares for select using (activo or es_admin());
create policy "catalogos lectura" on divisiones_bench for select using (true);
create policy "admin escribe" on ligas for all using (es_admin()) with check (es_admin());
create policy "admin escribe" on categorias for all using (es_admin()) with check (es_admin());
create policy "admin escribe" on equipos for all using (es_admin()) with check (es_admin());
create policy "general escribe" on pruebas for all using (es_admin_general()) with check (es_admin_general());
create policy "general escribe" on estandares for all using (es_admin_general()) with check (es_admin_general());
create policy "atleta propone equipo" on equipos for insert with check (auth.uid() is not null and not aprobado and propuesto_por = auth.uid());

-- Usuarios
create policy "ve su cuenta" on usuarios for select using (id = auth.uid() or es_admin());
create policy "general administra" on usuarios for all using (es_admin_general()) with check (es_admin_general());
create policy "general ve" on cambios_estado_cuenta for select using (es_admin_general());

-- Atletas: el atleta ve y edita lo suyo (los campos bloqueados se controlan en el servidor)
create policy "atleta ve el suyo" on atletas for select using (usuario_id = auth.uid() or es_admin());
create policy "admin administra atletas" on atletas for all using (es_admin()) with check (es_admin());
create policy "historial" on historial_atleta for select using (es_admin() or atleta_id in (select id from atletas where usuario_id = auth.uid()));
create policy "consentimientos" on consentimientos for select using (es_admin() or atleta_id in (select id from atletas where usuario_id = auth.uid()));
create policy "consentimientos admin" on consentimientos for all using (es_admin()) with check (es_admin());

-- Combines: los publicados se ven en el calendario
create policy "combines lectura" on combines for select using (publicado or es_admin());
create policy "combines general" on combines for all using (es_admin_general()) with check (es_admin_general());
create policy "inscripciones" on inscripciones for select using (es_admin() or atleta_id in (select id from atletas where usuario_id = auth.uid()));
create policy "inscripciones admin" on inscripciones for all using (es_admin()) with check (es_admin());

-- Fichas y evaluaciones: el atleta ve lo suyo publicado; el resto solo Administradores
create policy "fichas" on fichas_combine for select using (es_admin() or atleta_id in (select id from atletas where usuario_id = auth.uid()));
create policy "fichas admin" on fichas_combine for all using (es_admin()) with check (es_admin());
create policy "evaluaciones admin" on evaluaciones for all using (es_admin()) with check (es_admin());
create policy "resultados admin" on resultados for all using (es_admin()) with check (es_admin());

create policy "auditoria" on auditoria for select using (es_admin_general());

-- ============================================================ Permisos del API
-- El proyecto no da acceso automático a tablas nuevas: se otorga aquí y la
-- seguridad por renglón (arriba) decide qué renglones ve cada quien.
grant usage on schema public to anon, authenticated;
grant select on ligas, categorias, equipos, posiciones, pruebas, estandares, divisiones_bench, combines to anon;
grant select, insert, update on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
