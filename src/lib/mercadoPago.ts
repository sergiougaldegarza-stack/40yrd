import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/server";
import { urlSitio } from "@/lib/correo";
import { enviarConfirmacionInscripcion } from "@/lib/correoConfirmacion";
import { estadoDeOrden } from "@/lib/mercadoPagoEstados";

/**
 * Pago en línea con Mercado Pago Checkout Pro (vía Orders API).
 * La página de pago es de Mercado Pago: nunca vemos ni guardamos datos de tarjeta.
 * Llaves (las pega Checo en Vercel, nunca por chat):
 *   MP_ACCESS_TOKEN    Access Token (el de prueba de la aplicación para la vista previa; el de producción para 40yrd.mx)
 *   MP_WEBHOOK_SECRET  Clave secreta de las notificaciones (Webhooks), para validar la firma
 */
const API = "https://api.mercadopago.com";
const token = () => process.env.MP_ACCESS_TOKEN ?? "";
export const mpConfigurado = () => token().length > 0;

async function mp<T>(ruta: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(`${API}${ruta}`, {
    ...init,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Mercado Pago ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json() as Promise<T>;
}

/**
 * Crea la order de Checkout Pro (Orders API; Preferences será descontinuada por Mercado Pago).
 * Los avisos (webhooks) se configuran en el panel de MP: evento "Order", URL de prueba = vista previa, producción = 40yrd.mx.
 */
export async function crearOrden(p: {
  inscripcionId: string; titulo: string; descripcion: string; monto: number; correo: string | null; dias: number;
}) {
  // En la vista previa de Vercel, Mercado Pago debe regresar a la misma vista previa (no a 40yrd.mx).
  const sitio = process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : urlSitio();
  // Se puede pagar (también OXXO/tiendas) mientras el lugar está apartado: máximo 3 días y nunca después del cierre.
  const vigencia = `P${p.dias}D`;
  const monto = p.monto.toFixed(2);
  const regreso = `${sitio}/pago/resultado`;
  return mp<{ id: string; checkout_url: string; status: string }>("/v1/orders", {
    method: "POST",
    headers: { "X-Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({
      type: "online",
      processing_mode: "manual",
      total_amount: monto,
      external_reference: p.inscripcionId,
      description: p.descripcion.slice(0, 250),
      expiration_time: vigencia,
      payer: p.correo ? { email: p.correo } : undefined,
      items: [{ title: p.titulo.slice(0, 250), unit_price: monto, quantity: 1, external_code: p.inscripcionId.slice(0, 30), description: p.descripcion.slice(0, 250), category_id: "services" }],
      config: {
        statement_descriptor: "40 YRD",
        default_payment_due_date: vigencia,
        payment_method: { max_installments: 1 }, // solo un pago, sin meses (Checo 2026-12-15)
        online: { success_url: regreso, pending_url: regreso, failure_url: regreso, auto_return: "approved" },
      },
    }),
  });
}

type PagoOrden = { id?: string | number; status?: string; status_detail?: string; amount?: string; paid_amount?: string; payment_method?: { id?: string; type?: string } };
type OrdenMP = {
  id: string; status: string; status_detail: string; external_reference: string | null; total_amount: string; total_paid_amount?: string; currency?: string;
  transactions?: { payments?: PagoOrden[] };
};

/**
 * Consulta la order directamente en Mercado Pago (nunca se confía en lo que diga el aviso o la URL)
 * y actualiza la inscripción. Al quedar pagada sale el correo de confirmación.
 */
export async function procesarOrden(ordenId: string): Promise<{ estado: string; inscripcionId: string | null }> {
  const o = await mp<OrdenMP>(`/v1/orders/${encodeURIComponent(ordenId)}`);
  const estado = estadoDeOrden(o.status);
  const inscripcionId = o.external_reference;
  if (!inscripcionId) return { estado, inscripcionId: null };
  const sb = supabaseAdmin();
  const { data: ins } = await sb.from("inscripciones").select("id, estado_pago, precio_aplicado").eq("id", inscripcionId).maybeSingle();
  if (!ins) return { estado, inscripcionId: null };

  const pago = o.transactions?.payments?.[0];
  await sb.from("pagos").upsert({
    inscripcion_id: ins.id, mp_pago_id: o.id, preferencia_id: o.id, estado: o.status, estado_detalle: o.status_detail,
    metodo: pago?.payment_method?.type ?? null, medio: pago?.payment_method?.id ?? null, monto: Number(o.total_amount), actualizado_en: new Date().toISOString(),
  }, { onConflict: "mp_pago_id" });

  const montoOk = (o.currency ?? "MXN") === "MXN" && Number(o.total_amount) + 0.01 >= Number(ins.precio_aplicado ?? 0);
  if (estado === "approved" && montoOk && ins.estado_pago !== "Pagado") {
    await sb.from("inscripciones").update({ estado_pago: "Pagado" }).eq("id", ins.id);
    await sb.from("auditoria").insert({ accion: "pago_en_linea", tabla: "inscripciones", registro_id: ins.id, despues: { mp_orden_id: o.id, monto: o.total_amount, metodo: pago?.payment_method?.type ?? null } });
    await enviarConfirmacionInscripcion(ins.id);
  } else if (estado === "cancelado" && ins.estado_pago === "Pendiente") {
    // La order venció o se canceló sin pago: se libera el lugar apartado.
    await sb.from("inscripciones").update({ apartado_hasta: null }).eq("id", ins.id).eq("estado_pago", "Pendiente").eq("metodo_pago", "mercadopago");
  } else if (estado === "refunded" && ins.estado_pago === "Pagado") {
    await sb.from("inscripciones").update({ estado_pago: "Reembolsado" }).eq("id", ins.id);
    await sb.from("auditoria").insert({ accion: "pago_reembolsado_mp", tabla: "inscripciones", registro_id: ins.id, despues: { mp_orden_id: o.id, estado: o.status } });
  }
  return { estado, inscripcionId: ins.id };
}

/**
 * Firma del aviso de Mercado Pago (encabezado x-signature "ts=…,v1=…").
 * Plantilla: id:<data.id>;request-id:<x-request-id>;ts:<ts>;  con HMAC-SHA256 y la clave secreta.
 * Sin MP_WEBHOOK_SECRET se acepta el aviso, porque de todos modos la order se consulta en Mercado Pago.
 */
export function firmaValida(firma: string | null, requestId: string | null, dataId: string) {
  const secreto = process.env.MP_WEBHOOK_SECRET;
  if (!secreto) return true;
  if (!firma) return false;
  const partes = Object.fromEntries(firma.split(",").map((x) => x.split("=").map((s) => s.trim()) as [string, string]));
  if (!partes.ts || !partes.v1) return false;
  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  let manifiesto = `id:${id};`;
  if (requestId) manifiesto += `request-id:${requestId};`;
  manifiesto += `ts:${partes.ts};`;
  const esperado = createHmac("sha256", secreto).update(manifiesto).digest("hex");
  const a = Buffer.from(esperado), b = Buffer.from(partes.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Pase de 2 horas para pagar justo al terminar el Pre-registro (aún sin sesión, porque falta confirmar el correo). */
const claveFirma = () => process.env.SUPABASE_SECRET_KEY ?? "";
export function paseDePago(atletaId: string, horas = 2) {
  const exp = Date.now() + horas * 3600_000;
  const base = `${atletaId}.${exp}`;
  return `${base}.${createHmac("sha256", claveFirma()).update(`pase-pago:${base}`).digest("base64url")}`;
}
export function leerPaseDePago(pase: string | null | undefined): string | null {
  if (!pase) return null;
  const [id, exp, firma] = pase.split(".");
  if (!id || !exp || !firma || Number(exp) < Date.now()) return null;
  const esperado = createHmac("sha256", claveFirma()).update(`pase-pago:${id}.${exp}`).digest("base64url");
  const a = Buffer.from(esperado), b = Buffer.from(firma);
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}
