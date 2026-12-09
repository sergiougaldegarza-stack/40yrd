-- El servidor (llave secreta = service_role) necesita permiso explícito: el revoke de 0003 se lo quitó.
grant execute on function aplicar_recalculo(uuid, jsonb, jsonb) to service_role;
