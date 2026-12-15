import Link from "next/link";
import { Encabezado } from "@/components/ui";
import { mpConfigurado, procesarOrden } from "@/lib/mercadoPago";
import { supabaseAdmin } from "@/lib/supabase/server";

export const metadata = { title: "Pago" };

/** Regreso desde Mercado Pago. Se consulta el pago directamente (no se confía en los parámetros de la URL). */
export default async function ResultadoPago({ searchParams }: PageProps<"/pago/resultado">) {
  const sp = await searchParams;
  // La order se identifica por order_id o, si no viene, por la última order que creamos para esa inscripción.
  let ordenId = typeof sp.order_id === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(sp.order_id) ? sp.order_id : null;
  const ref = typeof sp.external_reference === "string" && /^[0-9a-f-]{36}$/.test(sp.external_reference) ? sp.external_reference : null;
  if (!ordenId && ref && mpConfigurado()) {
    const { data } = await supabaseAdmin().from("pagos").select("mp_pago_id").eq("inscripcion_id", ref).order("creado_en", { ascending: false }).limit(1).maybeSingle();
    ordenId = data?.mp_pago_id ?? null;
  }
  let estado = "desconocido";
  if (ordenId && mpConfigurado()) {
    try { estado = (await procesarOrden(ordenId)).estado; } catch (e) { console.error(e); }
  } else if (sp.status === "null" || sp.collection_status === "null") estado = "cancelado";

  const textos: Record<string, { t: string; d: string; color: string }> = {
    approved: { t: "¡Pago recibido!", d: "Tu lugar está apartado. En unos minutos te llega el correo de confirmación con tu folio y lo que debes llevar.", color: "text-marca" },
    pending: { t: "Pago pendiente", d: "Si elegiste efectivo en OXXO o tienda, o transferencia, tu inscripción se confirma sola cuando Mercado Pago acredite el pago y te llega el correo. Paga antes de la fecha límite de la ficha.", color: "text-normal" },
    in_process: { t: "Pago en revisión", d: "Mercado Pago está revisando el pago. Te avisaremos por correo en cuanto se acredite.", color: "text-normal" },
    rejected: { t: "El pago no pasó", d: "Mercado Pago rechazó el pago. Puedes intentar con otra tarjeta u otra forma de pago desde Mi perfil.", color: "text-bajo" },
    cancelado: { t: "Pago cancelado", d: "No se hizo ningún cargo. Puedes intentarlo de nuevo cuando quieras desde Mi perfil.", color: "text-suave" },
    desconocido: { t: "Estamos confirmando tu pago", d: "Si ya pagaste, te llegará el correo de confirmación en cuanto se acredite. Dudas: contacto@40yrd.mx.", color: "text-suave" },
  };
  const m = textos[estado] ?? textos.desconocido;
  return (
    <div className="mx-auto max-w-xl">
      <Encabezado icono="combines" etiqueta="Inscripción" titulo="Pago" />
      <div className="tarjeta p-6">
        <h2 className={`titulo mb-2 text-xl italic ${m.color}`}>{m.t}</h2>
        <p className="text-sm">{m.d}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/mi-perfil" className="btn btn-marca">Ir a Mi perfil</Link>
          <Link href="/pruebas" className="btn btn-sec">Conoce las pruebas</Link>
        </div>
      </div>
    </div>
  );
}
