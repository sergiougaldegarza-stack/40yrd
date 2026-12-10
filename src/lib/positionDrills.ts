import "server-only";
import ExcelJS from "exceljs";
import path from "node:path";
import { DRILLS_DEFENSIVOS, DRILLS_OFENSIVOS } from "./drills";

/** Formato de Position Drills (Checo 2026-12-10). Una hoja por posición; el coach marca una opción por drill.
 *  Se genera con scripts/generar_plantilla_drills.py → plantillas/plantilla_position_drills.xlsx. */
export const NIVELES = [
  { etiqueta: "Élite", n: 5 }, { etiqueta: "Muy bueno", n: 4 }, { etiqueta: "Aceptable", n: 3 },
  { etiqueta: "En desarrollo", n: 2 }, { etiqueta: "No lo completa", n: 1 },
] as const;
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const NIVEL_DE = new Map(NIVELES.map((x) => [norm(x.etiqueta), x.n]));
export const etiquetaNivel = (n: number) => NIVELES.find((x) => x.n === n)?.etiqueta ?? "";

const g = (p: string) => [...DRILLS_DEFENSIVOS, ...DRILLS_OFENSIVOS].find((x) => x.posicion === p)!.drills.map((d) => d.nombre);
/** Hojas del formato, en el mismo orden y con los mismos drills que el generador. */
export const HOJAS: { hoja: string; drills: string[] }[] = [
  { hoja: "DB", drills: g("DB") }, { hoja: "LB", drills: g("LB") }, { hoja: "DL", drills: g("DL") }, { hoja: "QB", drills: g("QB") },
  { hoja: "RB-FB", drills: g("RB/FB") }, { hoja: "WR", drills: g("WR/TE") }, { hoja: "TE", drills: [...g("WR/TE"), ...g("TE")] },
  { hoja: "OL", drills: g("OL") },
];
export function hojaDePosicion(p: string | null | undefined): string | null {
  const x = (p ?? "").toUpperCase().trim();
  if (!x) return null;
  if (["CB", "S", "DB"].includes(x)) return "DB";
  if (["DT", "DE", "DL"].includes(x)) return "DL";
  if (["RB", "FB"].includes(x)) return "RB-FB";
  if (x.startsWith("OL")) return "OL";
  return HOJAS.some((h) => h.hoja === x) ? x : null;
}

const INS_PRIMERA = 4, INS_ULTIMA = 303, F0 = 8, CAP = 30;

function valor(c: ExcelJS.Cell): unknown {
  const v = c.value;
  if (v && typeof v === "object") {
    if ("result" in v) return (v as { result: unknown }).result;
    if ("richText" in v) return (v as { richText: { text: string }[] }).richText.map((t) => t.text).join("");
    if ("text" in v) return (v as { text: string }).text;
  }
  return v;
}
const texto = (c: ExcelJS.Cell) => { const v = valor(c); return v == null || v === "" ? null : String(v).trim(); };

export interface InscritoDrills { folio: number; nombre: string; posicion: string; categoria: string | null; equipo: string | null }

/** Formato con el Combine y los inscritos ya cargados (los atletas pasan solos a la hoja de su posición). */
export async function formatoDrillsConInscritos(combine: { nombre: string; folio: string; fecha: string; sede: string }, inscritos: InscritoDrills[]) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path.join(process.cwd(), "plantillas", "plantilla_position_drills.xlsx"));
  const ini = wb.getWorksheet("Inicio")!;
  const meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const [a, m, d] = combine.fecha.split("-").map(Number);
  ini.getCell("C5").value = combine.nombre;
  ini.getCell("C6").value = combine.folio;
  ini.getCell("C7").value = `${d} de ${meses[m - 1]} de ${a}`;
  ini.getCell("C8").value = combine.sede;
  const ins = wb.getWorksheet("Inscritos")!;
  inscritos.slice(0, INS_ULTIMA - INS_PRIMERA + 1).forEach((x, i) => {
    const r = ins.getRow(INS_PRIMERA + i);
    r.getCell(1).value = x.folio; r.getCell(2).value = x.nombre; r.getCell(3).value = x.posicion;
    r.getCell(4).value = x.categoria; r.getCell(5).value = x.equipo;
  });
  // exceljs no conserva el área de impresión de estas dos hojas: se vuelve a poner.
  ins.pageSetup.printArea = "A1:E103";
  const res = wb.getWorksheet("Resumen");
  if (res) res.pageSetup.printArea = "A1:I103";
  wb.calcProperties.fullCalcOnLoad = true;
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export interface FilaDrills {
  hoja: string; fila: number; folio: number; nombre: string; posicion: string;
  calificaciones: { drill: string; nivel: number | null }[]; coach: string | null; observaciones: string | null;
}
export interface ErrorDrills { hoja: string; fila: number; mensaje: string }

/** Lee el formato lleno. Los atletas de cada hoja se ubican igual que las fórmulas del formato: en el orden de «Inscritos». */
export async function leerFormatoDrills(buffer: ArrayBuffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const ins = wb.getWorksheet("Inscritos");
  const ini = wb.getWorksheet("Inicio");
  if (!ins || !ini || !HOJAS.every((h) => wb.getWorksheet(h.hoja)))
    throw new Error("El archivo no es el formato de Position Drills de 40 YRD. Descárgalo desde el panel del Combine.");
  const folioCombine = texto(ini.getCell("C6"));
  const errores: ErrorDrills[] = [];
  const porHoja = new Map<string, { fila: number; folio: number; nombre: string; posicion: string }[]>();
  for (let r = INS_PRIMERA; r <= INS_ULTIMA; r++) {
    const row = ins.getRow(r);
    const folio = texto(row.getCell(1)), nombre = texto(row.getCell(2)), posicion = texto(row.getCell(3));
    if (!folio && !nombre && !posicion) continue;
    const hoja = hojaDePosicion(posicion);
    if (!hoja) { errores.push({ hoja: "Inscritos", fila: r, mensaje: `Posición «${posicion ?? ""}» no válida.` }); continue; }
    if (!folio || !/^\d+$/.test(folio)) { errores.push({ hoja: "Inscritos", fila: r, mensaje: "Falta el folio del atleta." }); continue; }
    const lista = porHoja.get(hoja) ?? [];
    lista.push({ fila: r, folio: Number(folio), nombre: nombre ?? "", posicion: posicion!.toUpperCase() });
    porHoja.set(hoja, lista);
  }
  const filas: FilaDrills[] = [];
  for (const { hoja, drills } of HOJAS) {
    const ws = wb.getWorksheet(hoja)!;
    const c0 = 4, nd = drills.length;
    const encabezados = drills.map((_, j) => texto(ws.getCell(7, c0 + j)));
    if (encabezados.some((e, j) => norm(e ?? "") !== norm(drills[j]))) {
      errores.push({ hoja, fila: 7, mensaje: "Los drills del encabezado no coinciden con el formato oficial." });
      continue;
    }
    const coach = texto(ws.getCell(3, nd + 6));
    const atletas = porHoja.get(hoja) ?? [];
    if (atletas.length > CAP) errores.push({ hoja, fila: F0 + CAP, mensaje: `La hoja admite ${CAP} atletas y hay ${atletas.length}.` });
    for (let k = 0; k < CAP; k++) {
      const r = F0 + k;
      const at = atletas[k];
      const marcas = drills.map((_, j) => texto(ws.getCell(r, c0 + j)));
      if (!at) {
        if (marcas.some(Boolean)) errores.push({ hoja, fila: r, mensaje: "Hay calificaciones en un renglón sin atleta." });
        continue;
      }
      const calificaciones = drills.map((drill, j) => {
        const m = marcas[j];
        if (!m) return { drill, nivel: null };
        const n = NIVEL_DE.get(norm(m));
        if (!n) errores.push({ hoja, fila: r, mensaje: `${at.nombre || `Folio ${at.folio}`}: «${m}» en ${drill} no es una opción válida.` });
        return { drill, nivel: n ?? null };
      });
      if (calificaciones.every((c) => c.nivel == null)) continue; // sin calificar: no se carga
      filas.push({ hoja, fila: r, folio: at.folio, nombre: at.nombre, posicion: at.posicion, calificaciones, coach, observaciones: texto(ws.getCell(r, nd + 8)) });
    }
  }
  return { folioCombine, filas, errores };
}

/** Promedio de los drills marcados (1 decimal) y estrellas enteras (redondeo). */
export function resumenDrills(cal: { nivel: number | null }[]) {
  const n = cal.map((c) => c.nivel).filter((x): x is number => x != null);
  if (!n.length) return { marcados: 0, promedio: null, estrellas: null };
  const promedio = Math.round((n.reduce((a, b) => a + b, 0) / n.length) * 10) / 10;
  return { marcados: n.length, promedio, estrellas: Math.min(5, Math.max(1, Math.round(promedio))) };
}
