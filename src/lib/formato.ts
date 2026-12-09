import { type CodigoPrueba, PRUEBAS_TIEMPO } from "./scoring";

const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export function fecha(f: string | Date | null | undefined) {
  if (!f) return "";
  const d = typeof f === "string" ? new Date(f.length === 10 ? f + "T12:00:00" : f) : f;
  return `${d.getDate()} ${meses[d.getMonth()]} ${d.getFullYear()}`;
}

export function pulgadasPiesTexto(pulg: number | null | undefined) {
  if (pulg == null) return "—";
  const p = Math.floor(pulg / 12);
  const resto = pulg - p * 12;
  return `${p}' ${Math.round(resto * 100) / 100}"`;
}

const fracciones: [number, string][] = [[0.125, "1/8"], [0.25, "1/4"], [0.375, "3/8"], [0.5, "1/2"], [0.625, "5/8"], [0.75, "3/4"], [0.875, "7/8"]];
export function estatura(pulg: number | null | undefined) {
  if (pulg == null) return "—";
  const p = Math.floor(pulg / 12);
  const i = Math.floor(pulg - p * 12);
  const fr = Math.round((pulg - p * 12 - i) * 1000) / 1000;
  const f = fracciones.find(([v]) => Math.abs(v - fr) < 0.02)?.[1];
  return `${p}' ${i}${f ? " " + f : ""}"`;
}

/** Resultado de una prueba con su unidad (Módulo 10, sección 9). */
export function resultado(codigo: CodigoPrueba | string, valor: number | null | undefined, extra?: { carga?: number | null; reps?: number | null }) {
  if (valor == null) return "—";
  if (PRUEBAS_TIEMPO.includes(codigo as CodigoPrueba)) return `${Number(valor).toFixed(2)} s`;
  if (codigo === "VERTICAL_JUMP") return `${Number(valor).toFixed(1)} in`;
  if (codigo === "BROAD_JUMP") return pulgadasPiesTexto(Number(valor));
  if (codigo === "BENCH_PRESS") {
    if (extra?.reps != null && extra?.carga != null) return `${extra.reps} × ${extra.carga} lb`;
    return `${Number(valor).toFixed(1)} reps`;
  }
  return String(valor);
}

export function estandar(codigo: string, valor: number | null | undefined) {
  if (valor == null) return "—";
  if (codigo === "BENCH_PRESS") return `${valor} reps × 225 lb`;
  return resultado(codigo, valor);
}

export function iniciales(nombre: string) {
  const partes = nombre.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 2 ? partes[partes.length - 2][0] : partes[1]?.[0] ?? "")).toUpperCase();
}

export function bandera(pais: string | null | undefined) {
  if (!pais || pais.length !== 2) return "";
  return String.fromCodePoint(...[...pais.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

export function fotoUrl(path: string | null | undefined) {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/fotos/${path}`;
}
