-- Consentimiento en línea (Checo 2026-12-10): el perfil es público con el consentimiento aceptado en el
-- Pre-registro (casilla única) + una evaluación publicada. La hoja física queda opcional (respaldo).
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
  and exists (select 1 from evaluaciones ev where ev.atleta_id = a.id and ev.estado = 'publicada');
