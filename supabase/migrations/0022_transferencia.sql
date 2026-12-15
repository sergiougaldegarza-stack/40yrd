-- Pago por transferencia directa a la cuenta de 40 YRD (sin comisión), con comprobante que sube el atleta.
-- Los datos bancarios NO van en la base: viven en variables de Vercel (TRANSF_BANCO, TRANSF_TITULAR, TRANSF_CLABE).
alter table inscripciones add column if not exists metodo_pago text check (metodo_pago in ('mercadopago', 'transferencia'));
alter table inscripciones add column if not exists apartado_hasta timestamptz;      -- lugar apartado 48 h mientras sube su comprobante
alter table inscripciones add column if not exists comprobante_path text;           -- bucket privado "comprobantes"
alter table inscripciones add column if not exists comprobante_en timestamptz;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('comprobantes', 'comprobantes', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

grant all on all tables in schema public to service_role;
