import "server-only";
import { headers } from "next/headers";
import { supabaseAdmin } from "./supabase/server";

/** IP de quien hace la petición (Vercel la pone en x-forwarded-for). */
export async function ipActual(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}

/**
 * Freno de intentos: ¿esta IP ya hizo `max` veces la acción en los últimos `minutos`?
 * Cuenta los renglones de la bitácora (auditoria), así funciona igual en todos los servidores de Vercel.
 */
export async function frenoActivo(accion: string, max: number, minutos: number): Promise<boolean> {
  const ip = await ipActual();
  if (!ip) return false;
  const desde = new Date(Date.now() - minutos * 60_000).toISOString();
  const { count } = await supabaseAdmin().from("auditoria").select("id", { count: "exact", head: true })
    .eq("accion", accion).eq("ip", ip).gte("creado_en", desde);
  return (count ?? 0) >= max;
}

/** Tiempo mínimo para llenar un formulario: un bot lo envía al instante; una persona tarda más. */
const SEGUNDOS_MINIMOS = 3;

/**
 * Revisión anti-bots de un formulario público (campos de <CamposAntiBot />):
 *  - "sitio_web" es una trampa invisible: una persona no la ve ni la llena; un bot sí.
 *  - "segundos_abierto" cuenta los segundos desde que se abrió el formulario (no depende del reloj del celular).
 */
export function pareceBot(form: FormData): boolean {
  if (String(form.get("sitio_web") ?? "").trim() !== "") return true;
  const segundos = Number(form.get("segundos_abierto") ?? "");
  return !Number.isFinite(segundos) || segundos < SEGUNDOS_MINIMOS;
}
