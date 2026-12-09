-- Recalcula una evaluación (cambio de posición del atleta o de estándar, Módulos 2 y 3).
-- Los resultados medidos no cambian; solo porcentajes, niveles, estrellas y estándar usado.
-- Solo la usa el servidor con la llave secreta.
create or replace function aplicar_recalculo(p_evaluacion uuid, p_evaluacion_datos jsonb, p_resultados jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  perform set_config('app.recalculo', 'si', true);
  update evaluaciones set
    posicion = p_evaluacion_datos->>'posicion',
    puntuacion = (p_evaluacion_datos->>'puntuacion')::numeric,
    estrellas = (p_evaluacion_datos->>'estrellas')::int,
    num_nr = (p_evaluacion_datos->>'num_nr')::int,
    num_excelente = (p_evaluacion_datos->>'num_excelente')::int,
    completa = (p_evaluacion_datos->>'completa')::boolean
  where id = p_evaluacion;
  for r in select * from jsonb_array_elements(p_resultados) loop
    update resultados set
      porcentaje = nullif(r->>'porcentaje', '')::numeric,
      nivel = nullif(r->>'nivel', '')::nivel_prueba,
      estandar_id = (r->>'estandar_id')::bigint,
      estandar_valor = (r->>'estandar_valor')::numeric,
      estandar_superado = (r->>'estandar_superado')::boolean
    where evaluacion_id = p_evaluacion and prueba_codigo = r->>'prueba_codigo';
  end loop;
  insert into auditoria (accion, tabla, registro_id, despues) values ('recalculo', 'evaluaciones', p_evaluacion::text, p_evaluacion_datos);
end $$;
revoke all on function aplicar_recalculo(uuid, jsonb, jsonb) from public, anon, authenticated;

-- Las funciones de apoyo de seguridad tampoco se exponen a visitantes
revoke execute on function rol_actual(), es_admin(), es_admin_general() from anon;
