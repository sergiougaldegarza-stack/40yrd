/** Tallas de playera del Combine (Checo 2026-12-24). Sin tallas infantiles. */
export const TALLAS = ["CH", "M", "G", "XL", "2XL"] as const;
export type Talla = (typeof TALLAS)[number];
export const esTalla = (t: unknown): t is Talla => typeof t === "string" && (TALLAS as readonly string[]).includes(t);

/** Grupos de posición del cuadro de tallas. */
export const GRUPOS = ["OL", "DL", "LB", "TE", "QB", "RB", "WR", "DB"] as const;
export type Grupo = (typeof GRUPOS)[number];

export function grupoPlayera(posicion: string | null | undefined): Grupo | null {
  const p = (posicion ?? "").toUpperCase();
  if (p.startsWith("OL")) return "OL";
  if (p === "DT" || p === "DE" || p === "DL") return "DL";
  if (p === "CB" || p === "S" || p === "DB") return "DB";
  if (p === "RB" || p === "FB") return "RB";
  return (GRUPOS as readonly string[]).includes(p) ? (p as Grupo) : null;
}

export type Cuadro = Record<Grupo, Record<Talla, number>>;
export const cuadroVacio = (): Cuadro => Object.fromEntries(GRUPOS.map((g) => [g, Object.fromEntries(TALLAS.map((t) => [t, 0]))])) as Cuadro;

/**
 * Estimado inicial para 100 atletas: es un cálculo de Claude por tipo de cuerpo de cada posición,
 * NO son datos reales. Se usa solo mientras no haya suficientes inscritos con talla.
 */
export const ESTIMADO_INICIAL: Cuadro = {
  OL: { CH: 0, M: 0, G: 2, XL: 7, "2XL": 9 },
  DL: { CH: 0, M: 0, G: 4, XL: 5, "2XL": 3 },
  LB: { CH: 0, M: 4, G: 7, XL: 2, "2XL": 0 },
  TE: { CH: 0, M: 1, G: 4, XL: 1, "2XL": 0 },
  QB: { CH: 1, M: 4, G: 2, XL: 0, "2XL": 0 },
  RB: { CH: 3, M: 6, G: 3, XL: 0, "2XL": 0 },
  WR: { CH: 6, M: 9, G: 3, XL: 0, "2XL": 0 },
  DB: { CH: 5, M: 7, G: 2, XL: 0, "2XL": 0 },
};

/** Con cuántos inscritos con talla la proyección deja el estimado y usa la distribución real. */
export const MINIMO_REAL = 20;

const suma = (c: Cuadro) => GRUPOS.reduce((s, g) => s + TALLAS.reduce((x, t) => x + c[g][t], 0), 0);

/**
 * Proyección hasta `objetivo` atletas: los inscritos cuentan con su talla real y los lugares
 * que faltan se reparten según la distribución real (desde MINIMO_REAL inscritos) o el estimado inicial.
 * Reparto por residuos mayores, así el total cuadra exacto.
 */
export function proyectar(real: Cuadro, objetivo: number): { faltan: Cuadro; base: "real" | "estimado"; total: Cuadro } {
  const nReal = suma(real);
  const base = nReal >= MINIMO_REAL ? "real" : "estimado";
  const ref = base === "real" ? real : ESTIMADO_INICIAL;
  const nRef = suma(ref);
  const faltanN = Math.max(0, objetivo - nReal);
  const faltan = cuadroVacio();
  const celdas: { g: Grupo; t: Talla; resto: number }[] = [];
  let asignado = 0;
  for (const g of GRUPOS) for (const t of TALLAS) {
    const exacto = nRef ? (ref[g][t] / nRef) * faltanN : 0;
    faltan[g][t] = Math.floor(exacto);
    asignado += faltan[g][t];
    celdas.push({ g, t, resto: exacto - Math.floor(exacto) });
  }
  celdas.sort((a, b) => b.resto - a.resto);
  for (let k = 0; asignado < faltanN && k < celdas.length; k++, asignado++) faltan[celdas[k].g][celdas[k].t]++;
  const total = cuadroVacio();
  for (const g of GRUPOS) for (const t of TALLAS) total[g][t] = real[g][t] + faltan[g][t];
  return { faltan, base, total };
}

export type GuiaPlayeras = { proveedor: string | null; medidas: Partial<Record<Talla, { pecho?: string; largo?: string }>> };
export const guiaLlena = (g: GuiaPlayeras | null) => !!g && TALLAS.some((t) => g.medidas[t]?.pecho || g.medidas[t]?.largo);

export type InsPlayera = { id: string; estado_pago: string; talla_playera: string | null; talla_entregada: string | null; posicion: string };

export const totalFila = (c: Cuadro, g: (typeof GRUPOS)[number]) => TALLAS.reduce((s, t) => s + c[g][t], 0);
export const totalCol = (c: Cuadro, t: Talla) => GRUPOS.reduce((s, g) => s + c[g][t], 0);

export function contarPlayeras(ins: InsPlayera[], campo: "talla_playera" | "talla_entregada") {
  const c = cuadroVacio();
  for (const i of ins) {
    const g = grupoPlayera(i.posicion), t = i[campo] as Talla | null;
    if (g && t && TALLAS.includes(t)) c[g][t]++;
  }
  return c;
}

/** Cuadro de tallas por posición, compras, entregas, stock y guía de medidas. */
/** Cuadro proyectado: cuentan con su talla real los inscritos que ya pagaron o mandaron comprobante. */
export function cuadroPlayeras(ins: InsPlayera[], objetivo: number) {
  const real = contarPlayeras(ins.filter((i) => ["Pagado", "Por validar"].includes(i.estado_pago)), "talla_playera");
  const nReal = GRUPOS.reduce((s, g) => s + totalFila(real, g), 0);
  return { real, nReal, ...proyectar(real, objetivo) };
}

