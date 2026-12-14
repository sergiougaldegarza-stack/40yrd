/**
 * Estaciones de Field Record (captura en sitio). Sin dependencias del servidor: lo usan la tableta y el servidor.
 * Cada estación: lista de atletas → Captura 1 → Captura 2 → Enviar (Checo 2026-12-14: "lo más simple posible").
 */
export type CodigoEstacion = "medidas" | "40y" | "shuttle" | "3conos" | "vertical" | "broad" | "bench";

export interface CampoEstacion { clave: string; etiqueta: string; unidad: string; decimales: boolean }
export interface Estacion {
  codigo: CodigoEstacion;
  nombre: string;
  /** Campos de cada captura (Captura 1 y Captura 2). En Medidas hay una sola captura. */
  campos: CampoEstacion[];
  dosCapturas: boolean;
}

const seg = (clave: string, etiqueta: string): CampoEstacion => ({ clave, etiqueta, unidad: "seg", decimales: true });
const pulg = (clave: string, etiqueta: string): CampoEstacion => ({ clave, etiqueta, unidad: "pulg", decimales: true });

export const ESTACIONES: Estacion[] = [
  { codigo: "medidas", nombre: "Medidas", dosCapturas: false, campos: [
    { clave: "pies", etiqueta: "Estatura (pies)", unidad: "pies", decimales: false },
    pulg("pulg", "Estatura (pulgadas)"),
    { clave: "peso", etiqueta: "Peso", unidad: "lb", decimales: true },
    pulg("brazo", "Largo de brazo"), pulg("mano", "Tamaño de mano"), pulg("wingspan", "Wingspan"),
  ] },
  { codigo: "40y", nombre: "40 yardas", dosCapturas: true, campos: [seg("t40", "40 yardas"), seg("s10", "Split 10 yardas")] },
  { codigo: "shuttle", nombre: "20 yd Shuttle", dosCapturas: true, campos: [seg("t", "Tiempo")] },
  { codigo: "3conos", nombre: "3 Conos", dosCapturas: true, campos: [seg("t", "Tiempo")] },
  { codigo: "vertical", nombre: "Vertical Jump", dosCapturas: true, campos: [pulg("d", "Salto")] },
  { codigo: "broad", nombre: "Broad Jump", dosCapturas: true, campos: [pulg("d", "Salto")] },
  { codigo: "bench", nombre: "Bench Press", dosCapturas: true, campos: [{ clave: "carga", etiqueta: "Carga", unidad: "lb", decimales: false }, { clave: "reps", etiqueta: "Repeticiones", unidad: "reps", decimales: false }] },
];

export const estacion = (c: string) => ESTACIONES.find((e) => e.codigo === c) ?? null;

/** Lo que envía la tableta. Un valor es número, "F" (falla: cuenta como intento) o vacío. */
export type Valor = number | "F" | null;
export interface EnvioEstacion {
  capturas: Record<string, Valor>[]; // [Captura 1, Captura 2] (Medidas: solo la primera)
  sinDato?: string | null;           // motivo si no hizo la prueba (Sin dato / no se presentó)
}

/** Valida un envío: devuelve un mensaje de error o null. */
export function revisarEnvio(e: Estacion, env: EnvioEstacion): string | null {
  if (env.sinDato) return null;
  const caps = e.dosCapturas ? env.capturas.slice(0, 2) : env.capturas.slice(0, 1);
  const algo = caps.some((c) => e.campos.some((k) => c?.[k.clave] != null));
  if (!algo) return "Captura al menos un dato.";
  for (const c of caps) for (const k of e.campos) {
    const v = c?.[k.clave];
    if (v == null || v === "F") continue;
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 1000) return `${k.etiqueta}: valor no válido.`;
  }
  if (e.codigo === "40y") for (const c of caps) {
    if (typeof c?.t40 === "number" && typeof c?.s10 === "number" && c.s10 >= c.t40) return "El split de 10 yardas no puede ser mayor que el de 40.";
  }
  if (e.codigo === "medidas") {
    const c = caps[0] ?? {};
    if (c.pies == null || c.pulg == null || c.peso == null) return "Estatura y peso son obligatorios.";
  }
  return null;
}
