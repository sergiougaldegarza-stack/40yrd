-- Archivos: fotos de atletas (públicas) y hojas de consentimiento (privadas).
-- Las subidas se hacen desde el servidor con la llave secreta, después de validar el rol.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('fotos', 'fotos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('consentimientos', 'consentimientos', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;
