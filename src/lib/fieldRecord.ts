import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/server";
import { filaDesdeEvaluacion, guardarFila, mapaEstandares } from "@/lib/evaluaciones";
import type { FilaCaptura } from "@/lib/captura";
import { aplicaBench, type CodigoPrueba, type Intento } from "@/lib/scoring";
import { hoyMx } from "@/lib/fechaMx";
import { estacion, revisarEnvio, type EnvioEstacion, type Valor } from "@/lib/fieldEstaciones";

/** Acceso de las tabletas: código del día del Combine. No cierra sesión ni se bloquea durante el evento. */
const COOKIE = "field_record";
/** Clave del día: 7 letras o números que escribe el Admin. */
export const CLAVE_VALIDA = /^[A-Z0-9]{7}$/;
export const normalizarClave = (t: string) => t.trim().toUpperCase().replace(/\s+/g, "");
/** Claves fáciles de adivinar que no se aceptan: ciudad + año (QRO2026) o un solo carácter repetido. */
export const claveDebil = (clave: string) => /^[A-Z]{3}(19|20)\d\d$/.test(clave) || /^(.)\1+$/.test(clave) || !/[A-Z]/.test(clave) || !/\d/.test(clave);
/** Sugerencia al azar, sin caracteres que se confunden (0/O, 1/I/L): más de 20 mil millones de combinaciones. */
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function sugerirClave(): string {
  for (;;) {
    const c = Array.from({ length: 7 }, () => ALFABETO[randomInt(ALFABETO.length)]).join("");
    if (!claveDebil(c)) return c;
  }
}

const firmar = (texto: string) => createHmac("sha256", process.env.SUPABASE_SECRET_KEY ?? "").update(`field:${texto}`).digest("base64url");

export interface AccesoField { combineId: string; nombre: string; folio: string; fecha: string }

async function combineConCodigo(codigo: string, combineId?: string) {
  const sb = supabaseAdmin();
  let q = sb.from("combines").select("id, nombre, folio, fecha, field_record, field_codigo, field_codigo_fecha").eq("field_record", true).eq("field_codigo", normalizarClave(codigo));
  if (combineId) q = q.eq("id", combineId);
  const { data } = await q.limit(1).maybeSingle();
  if (!data) return null;
  const hoy = hoyMx();
  if (hoy !== data.field_codigo_fecha && hoy !== data.fecha) return null; // código del día
  return data;
}

/** Revisa el código y deja la tableta conectada (cookie firmada hasta el día siguiente). */
export async function entrarConCodigo(codigo: string, combineId?: string): Promise<AccesoField | null> {
  const c = await combineConCodigo(codigo, combineId);
  if (!c) return null;
  const valor = `${c.id}.${c.field_codigo}`;
  (await cookies()).set(COOKIE, `${valor}.${firmar(valor)}`, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 36 * 3600 });
  return { combineId: c.id, nombre: c.nombre, folio: c.folio, fecha: c.fecha };
}

/**
 * Enlace del staff (Checo 2026-12-16): abre el Field Record desde el celular sin teclear la clave.
 * La firma va amarrada a la clave actual: si el Admin cambia la clave o apaga el Field Record, el enlace deja de servir.
 * Igual que la clave, solo funciona el día del Combine.
 */
export const rutaEnlaceStaff = (combineId: string, clave: string) => `/field/staff/${combineId}.${firmar(`staff:${combineId}.${clave}`)}`;
export async function entrarConEnlaceStaff(token: string): Promise<AccesoField | null> {
  const [id, firma] = token.split(".");
  if (!id || !firma || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabaseAdmin().from("combines").select("field_record, field_codigo").eq("id", id).maybeSingle();
  if (!data?.field_record || !data.field_codigo) return null;
  const a = Buffer.from(firmar(`staff:${id}.${data.field_codigo}`)), b = Buffer.from(firma);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return entrarConCodigo(data.field_codigo, id);
}

/** Tableta con acceso vigente, o null. Se revisa contra la base en cada uso: cambiar el código desconecta. */
export async function accesoField(): Promise<AccesoField | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return null;
  const [id, codigo, firma] = v.split(".");
  if (!id || !codigo || !firma) return null;
  const a = Buffer.from(firmar(`${id}.${codigo}`)), b = Buffer.from(firma);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const c = await combineConCodigo(codigo, id);
  return c ? { combineId: c.id, nombre: c.nombre, folio: c.folio, fecha: c.fecha } : null;
}

export interface AtletaLista { atletaId: string; folio: number; nombre: string; posicion: string; grupo: string | null; capturado: boolean; ultimo: EnvioEstacion | null }

/** Inscritos pagados, por posición y luego folio de inscripción (Checo), con lo que ya se capturó en esa estación. */
export async function listaEstacion(combineId: string, codigoEstacion: string): Promise<AtletaLista[]> {
  const sb = supabaseAdmin();
  const [{ data: ins }, { data: pos }, { data: caps }] = await Promise.all([
    sb.from("inscripciones").select("folio_atleta, atleta_id, grupo, atletas(nombre_completo, posicion_principal, fecha_nacimiento), combines(fecha)").eq("combine_id", combineId).eq("estado_pago", "Pagado"),
    sb.from("posiciones").select("codigo, orden"),
    sb.from("field_capturas").select("atleta_id, datos").eq("combine_id", combineId).eq("estacion", codigoEstacion).order("creado_en", { ascending: false }),
  ]);
  const orden = new Map((pos ?? []).map((p) => [p.codigo, p.orden as number]));
  const hechos = new Map<string, EnvioEstacion>();
  for (const c of caps ?? []) if (!hechos.has(c.atleta_id)) hechos.set(c.atleta_id, c.datos as EnvioEstacion);
  return (ins ?? [])
    // Bench Press solo para 15 años o más el día del Combine (Checo 2026-12-18).
    .filter((i) => codigoEstacion !== "bench" || aplicaBench((i.atletas as unknown as { fecha_nacimiento: string | null }).fecha_nacimiento, (i.combines as unknown as { fecha: string } | null)?.fecha))
    .map((i) => {
      const a = i.atletas as unknown as { nombre_completo: string; posicion_principal: string };
      return { atletaId: i.atleta_id, folio: i.folio_atleta, nombre: a.nombre_completo, posicion: a.posicion_principal, grupo: (i.grupo as string | null) ?? null, capturado: hechos.has(i.atleta_id), ultimo: hechos.get(i.atleta_id) ?? null };
    })
    .sort((x, y) => (orden.get(x.posicion) ?? 99) - (orden.get(y.posicion) ?? 99) || x.folio - y.folio);
}

const aIntento = (v: Valor | undefined): Intento => (v === "F" ? "F" : typeof v === "number" ? v : null);
const PRUEBA: Record<string, Exclude<CodigoPrueba, "BENCH_PRESS">> = { shuttle: "20Y_SHUTTLE", "3conos": "3CONE_DRILL", vertical: "VERTICAL_JUMP", broad: "BROAD_JUMP" };

/**
 * Guarda lo que envía una estación y recalcula la evaluación del atleta (queda visible al momento).
 * Parte de lo ya guardado (incluye correcciones del Admin) y solo reemplaza la prueba de esa estación.
 */
export async function guardarEstacion(acceso: AccesoField, codigoEstacion: string, atletaId: string, env: EnvioEstacion): Promise<{ error?: string; ok?: true }> {
  const e = estacion(codigoEstacion);
  if (!e) return { error: "Estación no válida." };
  const problema = revisarEnvio(e, env);
  if (problema) return { error: problema };
  const sb = supabaseAdmin();
  const combineId = acceso.combineId;

  const { data: ins } = await sb.from("inscripciones").select("folio_atleta, atletas(id, nombre_completo, tipo_documento, numero_documento, posicion_principal)").eq("combine_id", combineId).eq("atleta_id", atletaId).eq("estado_pago", "Pagado").maybeSingle();
  if (!ins) return { error: "El atleta no está inscrito en este Combine." };
  const a = ins.atletas as unknown as { id: string; nombre_completo: string; tipo_documento: string; numero_documento: string; posicion_principal: string };

  const { data: ev } = await sb.from("evaluaciones").select("id, estado").eq("atleta_id", atletaId).eq("combine_id", combineId).maybeSingle();
  if (ev && ev.estado !== "borrador") return { error: "Este Combine ya se cerró para este atleta: no se puede modificar." };

  const h = await headers();
  await sb.from("field_capturas").insert({
    combine_id: combineId, atleta_id: atletaId, estacion: e.codigo, datos: env,
    ip: h.get("x-forwarded-for")?.split(",")[0] ?? null, dispositivo: h.get("user-agent")?.slice(0, 250) ?? null,
  });

  const previa = ev ? await filaDesdeEvaluacion(sb, ev.id) : null;
  const vacio: [Intento, Intento] = [null, null];
  const f: FilaCaptura = previa?.fila ?? {
    fila: 0, folio: String(ins.folio_atleta), tipo_documento: a.tipo_documento, numero_documento: a.numero_documento, nombre: a.nombre_completo,
    posicion: a.posicion_principal, categoria: null, consentimiento: null, pago: "Pagado",
    estatura_pies: null, estatura_pulg: null, estatura_fracc: null, peso: null, brazo: null, mano: null, wingspan: null,
    intentos: { "10Y_SPLIT": vacio, "40Y_DASH": vacio, "20Y_SHUTTLE": vacio, "3CONE_DRILL": vacio, VERTICAL_JUMP: vacio, BROAD_JUMP: vacio },
    bench: [{ carga: null, reps: null }, { carga: null, reps: null }], observaciones: null, motivo_sd: null,
  };
  f.folio = String(ins.folio_atleta);
  const [c1, c2] = [env.capturas[0] ?? {}, env.capturas[1] ?? {}];
  const nr: [Intento, Intento] = ["NR", "NR"];

  if (e.codigo === "medidas") {
    if (!env.sinDato) {
      const pul = typeof c1.pulg === "number" ? c1.pulg : 0;
      f.estatura_pies = typeof c1.pies === "number" ? c1.pies : null;
      f.estatura_pulg = Math.floor(pul);
      f.estatura_fracc = Math.round((pul - Math.floor(pul)) * 1000) / 1000;
      f.peso = typeof c1.peso === "number" ? c1.peso : null;
      f.brazo = typeof c1.brazo === "number" ? c1.brazo : null;
      f.mano = typeof c1.mano === "number" ? c1.mano : null;
      f.wingspan = typeof c1.wingspan === "number" ? c1.wingspan : null;
    }
  } else if (e.codigo === "40y") {
    f.intentos["40Y_DASH"] = env.sinDato ? nr : [aIntento(c1.t40), aIntento(c2.t40)];
    f.intentos["10Y_SPLIT"] = env.sinDato ? nr : [aIntento(c1.s10), aIntento(c2.s10)];
  } else if (e.codigo === "bench") {
    f.bench = env.sinDato
      ? [{ carga: "NR", reps: "NR" }, { carga: "NR", reps: "NR" }]
      : [{ carga: aIntento(c1.carga), reps: aIntento(c1.reps) }, { carga: aIntento(c2.carga), reps: aIntento(c2.reps) }];
  } else {
    f.intentos[PRUEBA[e.codigo]] = env.sinDato ? nr : [aIntento(c1.t ?? c1.d), aIntento(c2.t ?? c2.d)];
  }

  // Motivo de "sin dato": se fija solo cuando ya no quedan pruebas pendientes, para que las que aún
  // no se hacen no cuenten como 0 durante el evento.
  if (env.sinDato) f.motivo_sd = env.sinDato;
  const { data: at } = await sb.from("atletas").select("fecha_nacimiento").eq("id", atletaId).maybeSingle();
  const { data: cb } = await sb.from("combines").select("fecha").eq("id", combineId).maybeSingle();
  const conBench = aplicaBench(at?.fecha_nacimiento, cb?.fecha);
  const pendientes = (Object.values(f.intentos) as Intento[][]).some((p) => p.every((x) => x == null)) || (conBench && f.bench.every((b) => b.carga == null && b.reps == null));
  const motivoGuardado = f.motivo_sd;
  if (pendientes) f.motivo_sd = null;

  const r = await guardarFila(sb, combineId, f, "", await mapaEstandares(sb), new Set());
  if (!r.guardada) return { error: r.alertas.find((x) => !x.startsWith("Aviso")) ?? "No se pudo guardar." };
  // Se conserva el motivo para cuando se completen las demás estaciones.
  if (pendientes && motivoGuardado) await sb.from("evaluaciones").update({ motivo_sd: motivoGuardado }).eq("atleta_id", atletaId).eq("combine_id", combineId).eq("estado", "borrador");
  return { ok: true };
}
