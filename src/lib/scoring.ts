/**
 * Reglas de puntuación de 40 YRD (Maestro General v1.3, Módulos 2 y 4).
 * Este archivo no depende de la base de datos: recibe números y devuelve números,
 * para que las mismas reglas se usen al cargar la plantilla, al revisar en
 * pantalla y al recalcular el ranking.
 */

export const PRUEBAS = [
  "10Y_SPLIT",
  "40Y_DASH",
  "20Y_SHUTTLE",
  "3CONE_DRILL",
  "BENCH_PRESS",
  "VERTICAL_JUMP",
  "BROAD_JUMP",
] as const;
export type CodigoPrueba = (typeof PRUEBAS)[number];

export const PRUEBAS_TIEMPO: CodigoPrueba[] = ["10Y_SPLIT", "40Y_DASH", "20Y_SHUTTLE", "3CONE_DRILL"];
export const PRUEBAS_DISTANCIA: CodigoPrueba[] = ["VERTICAL_JUMP", "BROAD_JUMP"];

export type Area = "Velocidad" | "Agilidad" | "Fuerza" | "Potencia";
export const AREA_DE: Record<CodigoPrueba, Area> = {
  "10Y_SPLIT": "Velocidad",
  "40Y_DASH": "Velocidad",
  "20Y_SHUTTLE": "Agilidad",
  "3CONE_DRILL": "Agilidad",
  BENCH_PRESS: "Fuerza",
  VERTICAL_JUMP: "Potencia",
  BROAD_JUMP: "Potencia",
};

export const POSICIONES = [
  "QB", "RB", "WR", "TE", "OL_TACKLE", "OL_GUARD", "OL_CENTER",
  "DT", "DE", "LB", "CB", "S", "DB",
] as const;
export type Posicion = (typeof POSICIONES)[number];

/** Posiciones sin promedio propio usan las de otra (Módulo 4, sección 4). */
export function grupoEstandar(p: Posicion): string {
  if (p.startsWith("OL_")) return "OL";
  if (p === "DB") return "CB";
  return p;
}

// ---------------------------------------------------------------- Bench Press

export type Division = "I" | "II" | "III" | "IV" | "V" | "VI";
export const DIVISIONES: { division: Division; pesoMasDe: number; cargaRef: number; cargaMin: number; cargaMax: number }[] = [
  { division: "I", pesoMasDe: 216, cargaRef: 225, cargaMin: 201, cargaMax: 225 },
  { division: "II", pesoMasDe: 194, cargaRef: 200, cargaMin: 166, cargaMax: 200 },
  { division: "III", pesoMasDe: 165, cargaRef: 165, cargaMin: 131, cargaMax: 165 },
  { division: "IV", pesoMasDe: 143, cargaRef: 130, cargaMin: 111, cargaMax: 130 },
  { division: "V", pesoMasDe: 121, cargaRef: 110, cargaMin: 101, cargaMax: 110 },
  { division: "VI", pesoMasDe: 0, cargaRef: 100, cargaMin: 65, cargaMax: 100 },
];

/**
 * División por peso corporal. "Más de X" es estricto, así que un peso justo en el
 * límite cae en la división más ligera, con carga de referencia menor: la que
 * más beneficia al atleta (Módulo 2, 5.1).
 */
export function divisionPorPeso(pesoLb: number) {
  return DIVISIONES.find((d) => pesoLb > d.pesoMasDe) ?? DIVISIONES[DIVISIONES.length - 1];
}

export const CARGA_NFL = 225;

// ---------------------------------------------------------------- Intentos

/** Un intento: número, "F" (inválido) o "NR" (no realizada). */
export type Intento = number | "F" | "NR" | null;

export function parseIntento(v: unknown): Intento {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = String(v).trim().toUpperCase().replace(",", ".");
  if (s === "") return null;
  if (s === "F") return "F";
  if (s === "NR") return "NR";
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export interface BenchIntento {
  carga: Intento; // libras levantadas (barra + discos)
  reps: Intento; // repeticiones válidas
}

export interface CapturaPrueba {
  codigo: CodigoPrueba;
  intentos?: Intento[]; // pruebas que no son Bench
  bench?: BenchIntento[]; // solo Bench
}

export type Nivel = "Excelente" | "Normal" | "Bajo" | "NR";

export interface ResultadoPrueba {
  codigo: CodigoPrueba;
  nr: boolean;
  /** Sin intento válido y sin NR: la evaluación no puede entrar al ranking. */
  faltante: boolean;
  mejor: number | null; // segundos, pulgadas o repeticiones equivalentes (Bench)
  porcentaje: number; // 0 a 100, con tope
  nivel: Nivel;
  estandarSuperado: boolean;
  // Solo Bench
  division?: Division;
  cargaRef?: number;
  cargaMejor?: number | null;
  repsMejor?: number | null;
  levanto225?: boolean;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function nivelDe(porcentaje: number): Exclude<Nivel, "NR"> {
  if (porcentaje >= 70) return "Excelente";
  if (porcentaje >= 40) return "Normal";
  return "Bajo";
}

function esNR(intentos: Intento[]) {
  return intentos.some((i) => i === "NR");
}

/**
 * Puntúa una prueba.
 * @param estandar valor 100% de la posición (en Bench, repeticiones NFL con 225 lb)
 * @param pesoLb peso de la Ficha Combine (solo Bench)
 */
export function puntuarPrueba(cap: CapturaPrueba, estandar: number, pesoLb?: number): ResultadoPrueba {
  const base = { codigo: cap.codigo, nr: false, faltante: false, mejor: null, porcentaje: 0, estandarSuperado: false };

  if (cap.codigo === "BENCH_PRESS") {
    const intentos = cap.bench ?? [];
    const div = pesoLb ? divisionPorPeso(pesoLb) : undefined;
    const extra = { division: div?.division, cargaRef: div?.cargaRef, cargaMejor: null, repsMejor: null, levanto225: false };
    if (intentos.some((i) => i.carga === "NR" || i.reps === "NR")) {
      return { ...base, ...extra, nr: true, nivel: "NR" };
    }
    let mejor: { eq: number; carga: number; reps: number } | null = null;
    let levanto225 = false;
    for (const i of intentos) {
      if (typeof i.carga !== "number" || typeof i.reps !== "number" || !div) continue;
      // Carga mínima de la división (Checo 2026-12-10): con menos peso el intento no cuenta,
      // para premiar a quien levanta más y no a quien hace muchas repeticiones con poco peso.
      if (i.carga < div.cargaMin) continue;
      if (i.reps > 0 && i.carga >= CARGA_NFL) levanto225 = true;
      // Fórmula de Epley (Checo 2026-12-10): 1RM estimado = carga × (1 + reps ÷ 30), convertido a
      // repeticiones equivalentes con la carga de referencia de la división. Con la carga exacta de la
      // división da las mismas repeticiones; subir el peso se premia y bajarlo no.
      const eq = Math.max(0, 30 * ((i.carga * (1 + i.reps / 30)) / div.cargaRef - 1));
      if (!mejor || eq > mejor.eq) mejor = { eq, carga: i.carga, reps: i.reps };
    }
    if (!mejor) return { ...base, ...extra, faltante: true, nivel: "Bajo" };
    const real = (100 * mejor.eq) / estandar;
    const porcentaje = r2(Math.min(100, real));
    return {
      ...base, ...extra,
      mejor: r2(mejor.eq),
      cargaMejor: mejor.carga,
      repsMejor: mejor.reps,
      levanto225,
      porcentaje,
      nivel: nivelDe(porcentaje),
      estandarSuperado: real >= 100,
    };
  }

  const intentos = cap.intentos ?? [];
  if (esNR(intentos)) return { ...base, nr: true, nivel: "NR" };
  const validos = intentos.filter((i): i is number => typeof i === "number" && i > 0);
  if (validos.length === 0) return { ...base, faltante: true, nivel: "Bajo" };

  const tiempo = PRUEBAS_TIEMPO.includes(cap.codigo);
  const mejor = tiempo ? Math.min(...validos) : Math.max(...validos);
  const real = tiempo ? (100 * estandar) / mejor : (100 * mejor) / estandar;
  const porcentaje = r2(Math.min(100, real));
  return { ...base, mejor, porcentaje, nivel: nivelDe(porcentaje), estandarSuperado: real >= 100 };
}

// ---------------------------------------------------------------- Evaluación completa

export interface ResumenEvaluacion {
  pruebas: ResultadoPrueba[];
  completa: boolean; // las 7 pruebas con resultado válido o NR
  puntuacion: number; // puntuación acumulada (con Position Drills si hay calificación publicada)
  puntuacionFisica: number; // solo las pruebas físicas
  drillsPct: number | null; // Position Drills en % (promedio ÷ 5 × 100), null si no hay calificación
  estrellas: 1 | 2 | 3 | 4 | 5;
  numNR: number;
  numExcelente: number;
  benchHecho: boolean;
  levanto225: boolean;
  porArea: Record<Area, number | null>; // solo informativa
}

/**
 * Bench Press solo para Juvenil (Checo 2026-12-18): 15 años o más cumplidos al 31 de diciembre del año del Combine
 * (Checo 2026-12-23; antes: cumplidos el día del Combine).
 * Para menores de 15 no se hace: la puntuación se calcula con las otras 6 pruebas y pueden llegar a 5 estrellas.
 */
export const EDAD_MINIMA_BENCH = 15;

/** Edad cumplida en una fecha (ambas "AAAA-MM-DD"). */
export function edadEnFecha(nacimiento: string, fecha: string): number {
  const [an, mn, dn] = nacimiento.slice(0, 10).split("-").map(Number);
  const [af, mf, df] = fecha.slice(0, 10).split("-").map(Number);
  return af - an - (mf < mn || (mf === mn && df < dn) ? 1 : 0);
}

/** ¿Le toca el Bench Press? Sin fecha de nacimiento se asume que sí (regla anterior). */
export function aplicaBench(nacimiento: string | null | undefined, fechaCombine: string | null | undefined): boolean {
  if (!nacimiento || !fechaCombine) return true;
  return edadEnFecha(nacimiento, `${fechaCombine.slice(0, 4)}-12-31`) >= EDAD_MINIMA_BENCH;
}

export function estrellasDe(puntuacion: number): 1 | 2 | 3 | 4 | 5 {
  if (puntuacion >= 85) return 5;
  if (puntuacion >= 70) return 4;
  if (puntuacion >= 55) return 3;
  if (puntuacion >= 40) return 2;
  return 1;
}

/**
 * Puntuación acumulada (Módulo 2, sección 8):
 * promedio de 7 pruebas, NR = 0; si no hizo el Bench se divide entre 6.
 * Estrellas solo por la puntuación overall (Checo 2026-12-11); levantar 225 lb es el distintivo
 * "Club 225", aparte. Quien no hace el Bench tiene máximo 4 estrellas.
 * Menores de 15 (benchAplica = false): el Bench no existe para ellos; se promedian 6 pruebas y no hay tope de 4.
 * Position Drills (drillsPromedio 1–5): si hay calificación publicada, puntuación = 90 % físicas + 10 % drills.
 */
/** Peso de Position Drills en la puntuación del Combine (Checo 2026-12-18): 10 %; las pruebas físicas el 90 %. */
export const PESO_DRILLS = 0.1;

export function resumirEvaluacion(todas: ResultadoPrueba[], { benchAplica = true, drillsPromedio = null }: { benchAplica?: boolean; drillsPromedio?: number | null } = {}): ResumenEvaluacion {
  const pruebas = benchAplica ? todas : todas.filter((p) => p.codigo !== "BENCH_PRESS");
  const bench = pruebas.find((p) => p.codigo === "BENCH_PRESS");
  const benchHecho = !!bench && !bench.nr && !bench.faltante;
  const levanto225 = !!bench?.levanto225;
  const cuentan = pruebas.filter((p) => !(p.codigo === "BENCH_PRESS" && p.nr));
  const divisor = !benchAplica || bench?.nr ? 6 : 7;
  const suma = cuentan.reduce((s, p) => s + (p.nr ? 0 : p.porcentaje), 0);
  const puntuacionFisica = r2(suma / divisor);
  // Position Drills (1 a 5) suman el 10 %: 5 = 100 %, 4 = 80 %... Sin calificación, solo las pruebas físicas.
  const drillsPct = drillsPromedio != null && drillsPromedio > 0 ? r2((Math.min(drillsPromedio, 5) / 5) * 100) : null;
  const puntuacion = drillsPct == null ? puntuacionFisica : r2(puntuacionFisica * (1 - PESO_DRILLS) + drillsPct * PESO_DRILLS);
  let estrellas = estrellasDe(puntuacion);
  if (estrellas === 5 && benchAplica && !benchHecho) estrellas = 4;

  const porArea = {} as Record<Area, number | null>;
  for (const area of ["Velocidad", "Agilidad", "Fuerza", "Potencia"] as Area[]) {
    const ps = pruebas.filter((p) => AREA_DE[p.codigo] === area && !p.nr && !p.faltante);
    porArea[area] = ps.length ? r2(ps.reduce((s, p) => s + p.porcentaje, 0) / ps.length) : null;
  }

  return {
    pruebas,
    completa: PRUEBAS.filter((c) => benchAplica || c !== "BENCH_PRESS").every((c) => pruebas.some((p) => p.codigo === c && !p.faltante)),
    puntuacion,
    puntuacionFisica,
    drillsPct,
    estrellas,
    numNR: pruebas.filter((p) => p.nr).length,
    numExcelente: pruebas.filter((p) => p.nivel === "Excelente").length,
    benchHecho,
    levanto225,
    porArea,
  };
}

// ---------------------------------------------------------------- Medidas

/** Estatura en pulgadas decimales a partir de pies, pulgadas y fracción. */
export function estaturaPulgadas(pies: number, pulgadas: number, fraccion = 0) {
  return r2(pies * 12 + pulgadas + fraccion);
}

/** "8'06\"" -> 102 pulgadas. Acepta números ya en pulgadas. */
export function piesPulgadasATexto(pulg: number) {
  const p = Math.floor(pulg / 12);
  const i = r2(pulg - p * 12);
  return `${p}' ${i}"`;
}
export function textoAPulgadas(v: string | number): number {
  if (typeof v === "number") return v;
  const m = v.match(/(\d+)\s*'\s*(\d+(?:\.\d+)?)?/);
  if (!m) return Number(v);
  return Number(m[1]) * 12 + Number(m[2] ?? 0);
}
