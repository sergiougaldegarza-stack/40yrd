-- Correo de confirmación de inscripción (Checo 2026-12-11): se envía una sola vez al marcar el pago
-- como "Pagado"; el Admin puede reenviarlo. Aquí se guarda cuándo se mandó por última vez.
alter table inscripciones add column if not exists confirmacion_enviada_en timestamptz;
