/**
 * Fila de la plantilla de captura del Combine (Módulo 11, sección 8) y sus
 * validaciones. Replica las alertas de la hoja "Captura": las que empiezan con
 * "Aviso:" no bloquean; las demás ponen la fila en REVISAR.
 */
import {
  type BenchIntento, type CapturaPrueba, type CodigoPrueba, type Intento, type Posicion,
  POSICIONES, divisionPorPeso, estaturaPulgadas, grupoEstandar, parseIntento, puntuarPrueba, resumirEvaluacion,
} from "./scoring";

export interface FilaCaptura {
  fila: number; // renglón en Excel
  folio: string | null;
  tipo_documento: string | null;
  numero_documento: string;
  nombre: string;
  posicion: string | null;
  categoria: string | null;
  consentimiento: string | null;
  pago: string | null;
  estatura_pies: number | null;
  estatura_pulg: number | null;
  estatura_fracc: number | null;
  peso: number | null;
  brazo: number | null;
  mano: number | null;
  wingspan: number | null;
  intentos: Record<Exclude<CodigoPrueba, "BENCH_PRESS">, [Intento, Intento]>;
  bench: [BenchIntento, BenchIntento];
  observaciones: string | null;
  /** Motivo obligatorio si alguna prueba queda sin dato (vacía o NR). Se publica solo como "SD" (Checo 2026-12-11). */
  motivo_sd?: string | null;
  /** false = no cumple 15 al 31 de diciembre del año del Combine: no hace Bench Press (Checo 2026-12-23). */
  bench_aplica?: boolean;
  /** Promedio publicado de Position Drills (1 a 5) en este Combine; suma el 10 %. */
  drills_promedio?: number | null;
}

/** Motivos de prueba sin dato (lista de la plantilla, columna Motivo_SD). */
export const MOTIVOS_SD = ["Lesión", "Molestia o precaución médica", "Decisión del atleta o tutor", "Clima o condición de la sede", "Falla de equipo", "Otro"] as const;

export type EstadoFila = "LISTO" | "LISTO CON AVISOS" | "REVISAR";

/** Récords NFL usados para pedir confirmación (igual que la plantilla v0.2). */
const LIMITE_CONFIRMAR = { "10Y_SPLIT": 1.4, "40Y_DASH": 4.21, "20Y_SHUTTLE": 3.73, "3CONE_DRILL": 6.28, VERTICAL_JUMP: 46, BROAD_JUMP: 147 };

const num = (v: Intento) => (typeof v === "number" ? v : null);
const mejorTiempo = (a: [Intento, Intento]) => { const v = a.map(num).filter((x): x is number => x != null && x > 0); return v.length ? Math.min(...v) : null; };
const mejorDist = (a: [Intento, Intento]) => { const v = a.map(num).filter((x): x is number => x != null && x > 0); return v.length ? Math.max(...v) : null; };
const esNR = (a: Intento[]) => a.some((x) => x === "NR");
const sinValor = (a: Intento[]) => !esNR(a) && a.every((x) => typeof x !== "number");

export function alertasFila(f: FilaCaptura, duplicados: Set<string>, confirmados: Set<string> = new Set()): string[] {
  const al: string[] = [];
  if (!f.numero_documento) al.push("Falta documento");
  if (f.tipo_documento === "CURP" && f.numero_documento.length !== 18) al.push("CURP debe tener 18 caracteres");
  if (duplicados.has(f.numero_documento)) al.push("Documento duplicado");
  if (!f.posicion) al.push("Falta posición");
  else if (!(POSICIONES as readonly string[]).includes(f.posicion)) al.push("Posición no válida");
  if (f.peso == null) al.push("Falta peso");
  if ([f.estatura_pies, f.estatura_pulg, f.brazo, f.mano, f.wingspan].some((v) => v == null)) al.push("Ficha Combine incompleta");

  const conBench = f.bench_aplica !== false;
  const faltan = (Object.values(f.intentos) as Intento[][]).filter(sinValor).length +
    (conBench && !esNR([f.bench[0].carga, f.bench[1].carga]) && f.bench.every((b) => typeof b.reps !== "number") ? 1 : 0);
  const nrs = (Object.values(f.intentos) as Intento[][]).filter(esNR).length + (conBench && esNR([f.bench[0].carga, f.bench[0].reps, f.bench[1].carga, f.bench[1].reps]) ? 1 : 0);
  if (faltan + nrs > 0) {
    if (!f.motivo_sd) al.push(`${faltan + nrs} pruebas sin dato: elige el motivo (Motivo_SD)`);
    else al.push(`Aviso: ${faltan + nrs} pruebas SD (${f.motivo_sd})`);
  }

  const m = {
    "10Y_SPLIT": mejorTiempo(f.intentos["10Y_SPLIT"]), "40Y_DASH": mejorTiempo(f.intentos["40Y_DASH"]),
    "20Y_SHUTTLE": mejorTiempo(f.intentos["20Y_SHUTTLE"]), "3CONE_DRILL": mejorTiempo(f.intentos["3CONE_DRILL"]),
    VERTICAL_JUMP: mejorDist(f.intentos.VERTICAL_JUMP), BROAD_JUMP: mejorDist(f.intentos.BROAD_JUMP),
  };
  const nombres: Record<string, string> = { "10Y_SPLIT": "10Y", "40Y_DASH": "40Y", "20Y_SHUTTLE": "Shuttle", "3CONE_DRILL": "3-Cone", VERTICAL_JUMP: "Vertical", BROAD_JUMP: "Broad" };
  for (const [k, lim] of Object.entries(LIMITE_CONFIRMAR)) {
    const v = m[k as keyof typeof m];
    if (v == null || confirmados.has(k)) continue;
    const sospechoso = k === "VERTICAL_JUMP" || k === "BROAD_JUMP" ? v > lim : v < lim;
    if (sospechoso) al.push(`Confirmar ${nombres[k]}`);
  }
  if (m["10Y_SPLIT"] != null && m["40Y_DASH"] != null && m["10Y_SPLIT"] >= m["40Y_DASH"]) al.push("10Y no puede ser mayor que 40Y");
  const tiempos = (["10Y_SPLIT", "40Y_DASH", "20Y_SHUTTLE", "3CONE_DRILL"] as const).flatMap((k) => f.intentos[k].map(num)).filter((x): x is number => x != null);
  if (tiempos.some((t) => t > 30)) al.push("Revisar unidades de tiempo");
  const vert = f.intentos.VERTICAL_JUMP.map(num).filter((x): x is number => x != null);
  const broad = f.intentos.BROAD_JUMP.map(num).filter((x): x is number => x != null);
  if (vert.some((v) => v > 60) || (broad.length > 0 && Math.max(...broad) < 20)) al.push("Revisar unidades de salto");
  if (!conBench && f.bench.some((b) => typeof b.carga === "number" || typeof b.reps === "number")) al.push("Aviso: menor de 15, el Bench no cuenta");
  if (conBench && f.bench.some((b) => (typeof b.carga === "number") !== (typeof b.reps === "number"))) al.push("Bench incompleto");
  if (conBench && f.peso != null) {
    const ref = divisionPorPeso(f.peso).cargaRef;
    if (f.bench.some((b) => typeof b.carga === "number" && b.carga !== ref)) al.push("Aviso: carga distinta a su división");
  }
  if (f.consentimiento !== "Sí") al.push("Aviso: sin consentimiento, no se publicará");
  if (f.pago !== "Pagado") al.push("Aviso: pago pendiente");
  return al;
}

export function estadoFila(alertas: string[]): EstadoFila {
  if (alertas.length === 0) return "LISTO";
  return alertas.every((a) => a.startsWith("Aviso:")) ? "LISTO CON AVISOS" : "REVISAR";
}

export function capturasDe(f: FilaCaptura): CapturaPrueba[] {
  return [
    ...(Object.entries(f.intentos) as [CodigoPrueba, Intento[]][]).map(([codigo, intentos]) => ({ codigo, intentos })),
    ...(f.bench_aplica === false ? [] : [{ codigo: "BENCH_PRESS" as const, bench: f.bench }]),
  ];
}

/** Calcula porcentajes, niveles y estrellas con los estándares de la posición. */
export function calcularFila(f: FilaCaptura, estandares: Map<string, { id: number; valor: number }>) {
  const grupo = grupoEstandar(f.posicion as Posicion);
  const pruebas = capturasDe(f).map((c) => {
    const est = estandares.get(`${grupo}|${c.codigo}`);
    if (!est) throw new Error(`Falta el estándar de ${grupo} en ${c.codigo}`);
    const p = puntuarPrueba(c, est.valor, f.peso ?? undefined);
    // Con motivo capturado, la prueba vacía queda "SD" (vale 0, como NR) y la evaluación se completa.
    const r = f.motivo_sd && p.faltante ? { ...p, faltante: false, nr: true, nivel: "NR" as const, mejor: null, porcentaje: 0 } : p;
    return { ...r, estandar_id: est.id, estandar_valor: est.valor };
  });
  return resumirEvaluacion(pruebas, { benchAplica: f.bench_aplica !== false, drillsPromedio: f.drills_promedio ?? null });
}

export const estaturaDeFila = (f: FilaCaptura) =>
  f.estatura_pies == null ? null : estaturaPulgadas(f.estatura_pies, f.estatura_pulg ?? 0, f.estatura_fracc ?? 0);

export { parseIntento };
