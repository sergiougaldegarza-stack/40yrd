import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/server";
import { urlSitio } from "@/lib/correo";
import { enviarConfirmacionInscripcion } from "@/lib/correoConfirmacion";

/**
 * Pago en línea con Mercado Pago Checkout Pro (vía Preferences API).
 * La página de pago es de Mercado Pago: nunca vemos ni guardamos datos de tarjeta.
 * Llaves (las pega Checo en Vercel, nunca por chat):
 *   MP_ACCESS_TOKEN    Access Token de la cuenta (TEST-… para pruebas, APP_USR-… en producción)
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

export async function crearPreferencia(p: {
  inscripcionId: string; titulo: string; descripcion: string; monto: number; correo: string | null; cierra: string;
}) {
  // En la vista previa de Vercel, Mercado Pago debe regresar y avisar a la misma vista previa (no a 40yrd.mx).
  const sitio = process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : urlSitio();
  // Vence al final del día de cierre (hora de CDMX); OXXO/tiendas no pueden pagarse después.
  const vence = `${p.cierra}T23:59:59.000-06:00`;
  const pref = await mp<{ id: string; init_point: string; sandbox_init_point: string }>("/checkout/preferences", {
    method: "POST",
    headers: { "X-Idempotency-Key": `${p.inscripcionId}-${Date.now()}` },
    body: JSON.stringify({
      items: [{ id: p.inscripcionId, title: p.titulo, description: p.descripcion, category_id: "services", quantity: 1, currency_id: "MXN", unit_price: p.monto }],
      payer: p.correo ? { email: p.correo } : undefined,
      external_reference: p.inscripcionId,
      notification_url: `${sitio}/api/mercadopago/webhook`,
      back_urls: { success: `${sitio}/pago/resultado`, pending: `${sitio}/pago/resultado`, failure: `${sitio}/pago/resultado` },
      auto_return: "approved",
      statement_descriptor: "40 YRD",
      expires: true,
      expiration_date_to: vence,
      date_of_expiration: vence,
    }),
  });
  return pref;
}

type PagoMP = {
  id: number; status: string; status_detail: string; external_reference: string | null;
  transaction_amount: number; payment_type_id: string; payment_method_id: string; currency_id: string;
};

/**
 * Consulta el pago directamente en Mercado Pago (nunca se confía en lo que diga el aviso)
 * y actualiza la inscripción. Al quedar aprobado sale el correo de confirmación.
 */
export async function procesarPago(mpPagoId: string): Promise<{ estado: string; inscripcionId: string | null }> {
  const p = await mp<PagoMP>(`/v1/payments/${encodeURIComponent(mpPagoId)}`);
  const inscripcionId = p.external_reference;
  if (!inscripcionId) return { estado: p.status, inscripcionId: null };
  const sb = supabaseAdmin();
  const { data: ins } = await sb.from("inscripciones").select("id, estado_pago, precio_aplicado").eq("id", inscripcionId).maybeSingle();
  if (!ins) return { estado: p.status, inscripcionId: null };

  await sb.from("pagos").upsert({
    inscripcion_id: ins.id, mp_pago_id: String(p.id), estado: p.status, estado_detalle: p.status_detail,
    metodo: p.payment_type_id, medio: p.payment_method_id, monto: p.transaction_amount, actualizado_en: new Date().toISOString(),
  }, { onConflict: "mp_pago_id" });

  const montoOk = p.currency_id === "MXN" && Number(p.transaction_amount) + 0.01 >= Number(ins.precio_aplicado ?? 0);
  if (p.status === "approved" && montoOk && ins.estado_pago !== "Pagado") {
    await sb.from("inscripciones").update({ estado_pago: "Pagado" }).eq("id", ins.id);
    await sb.from("auditoria").insert({ accion: "pago_en_linea", tabla: "inscripciones", registro_id: ins.id, despues: { mp_pago_id: String(p.id), monto: p.transaction_amount, metodo: p.payment_type_id } });
    await enviarConfirmacionInscripcion(ins.id);
  } else if ((p.status === "refunded" || p.status === "charged_back") && ins.estado_pago === "Pagado") {
    await sb.from("inscripciones").update({ estado_pago: "Reembolsado" }).eq("id", ins.id);
    await sb.from("auditoria").insert({ accion: "pago_reembolsado_mp", tabla: "inscripciones", registro_id: ins.id, despues: { mp_pago_id: String(p.id), estado: p.status } });
  }
  return { estado: p.status, inscripcionId: ins.id };
}

/**
 * Firma del aviso de Mercado Pago (encabezado x-signature "ts=…,v1=…").
 * Plantilla: id:<data.id>;request-id:<x-request-id>;ts:<ts>;  con HMAC-SHA256 y la clave secreta.
 * Sin MP_WEBHOOK_SECRET se acepta el aviso, porque de todos modos el pago se consulta en Mercado Pago.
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
