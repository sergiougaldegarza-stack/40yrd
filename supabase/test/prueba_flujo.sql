-- Prueba del flujo con datos ficticios
\set ON_ERROR_STOP 0
insert into auth.users values ('00000000-0000-0000-0000-000000000001','admin@ejemplo.test'),('00000000-0000-0000-0000-000000000002','cap@ejemplo.test');
insert into usuarios (id, rol, nombre, correo_contacto) values
 ('00000000-0000-0000-0000-000000000001','admin_general','Admin Ejemplo','admin@ejemplo.test'),
 ('00000000-0000-0000-0000-000000000002','admin_combine','Captura Ejemplo','cap@ejemplo.test');
insert into atletas (id, nombre_completo, tipo_documento, numero_documento, fecha_nacimiento, posicion_principal, correo, tipo_correo, tutor_nombre, consentimiento_path, liga_id)
values ('10000000-0000-0000-0000-000000000001','Atleta Ficticio Uno','CURP','XEXX010101HNEXXXA4','2009-01-01','RB','familia@ejemplo.test','Madre','Tutora Ficticia','x.pdf',1);
update atletas set posicion_principal='WR' where id='10000000-0000-0000-0000-000000000001';
select count(*) as historial, count(hasta) as cerrados from historial_atleta;
insert into combines (id, folio, nombre, ciudad, sede, fecha) values ('20000000-0000-0000-0000-000000000001','QRO-001','Combine piloto','Querétaro','Sede de prueba','2027-01-20');
insert into evaluaciones (id, atleta_id, combine_id, posicion, puntuacion, estrellas, num_nr, num_excelente, completa)
values ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','WR',75,4,0,5,true);
insert into resultados (evaluacion_id, prueba_codigo, prueba_version, mejor, porcentaje, nivel) values ('30000000-0000-0000-0000-000000000001','40Y_DASH',1,4.9,91.4,'Excelente');
\echo '--- debe fallar: publicar desde borrador'
update evaluaciones set estado='publicada' where id='30000000-0000-0000-0000-000000000001';
update evaluaciones set estado='enviada' where id='30000000-0000-0000-0000-000000000001';
\echo '--- debe fallar: editar resultado de enviada'
update resultados set mejor=4.5;
\echo '--- debe fallar: Admin Combine publica'
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
update evaluaciones set estado='publicada' where id='30000000-0000-0000-0000-000000000001';
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
update evaluaciones set estado='publicada', publicada_en=now() where id='30000000-0000-0000-0000-000000000001';
reset request.jwt.claim.sub;
\echo '--- debe fallar: volver a borrador'
update evaluaciones set estado='borrador' where id='30000000-0000-0000-0000-000000000001';
select lugar, nombre_completo, posicion, puntuacion, estrellas from v_ranking;
select count(*) as records from v_records_historicos;
