import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import BI from "./qb_infantil_banco.json";
import BJ from "./qb_juvenil_banco.json";
import LI from "./qb_infantil.json";
import LJ from "./qb_juvenil.json";
import BC from "./qb_college_banco.json";
import LC from "./qb_college.json";
import BP from "./qb_pro_banco.json";
import LP from "./qb_pro.json";
import { NIVELES, type NombreNivel } from "./niveles";

/**
 * Evaluación de Football IQ calificada en el servidor: el banco con sus respuestas nunca llega al
 * navegador. El servidor escoge las preguntas, mide el tiempo y calcula el Score (Checo 2026-12-30).
 */
export const ACREDITA = 0.8, POR_INTENTO = 15, GRACIA_S = 2;
type PB = { id: string; leccion: string; tema: string; pregunta: string; opciones: string[]; correcta: number; porque: string };
const BANCOS: Partial<Record<string, Partial<Record<NombreNivel, { banco: PB[]; reparto: [string, number][] }>>>> = {
  QB: { Infantil: BI as { banco: PB[]; reparto: [string, number][] }, Juvenil: BJ as { banco: PB[]; reparto: [string, number][] }, College: BC as { banco: PB[]; reparto: [string, number][] }, PRO: BP as { banco: PB[]; reparto: [string, number][] } },
};
const LECCIONES: Partial<Record<string, Partial<Record<NombreNivel, string[]>>>> = {
  QB: { Infantil: LI.etapas.flatMap((e) => e.lecciones.map((l) => l.id)), Juvenil: LJ.etapas.flatMap((e) => e.lecciones.map((l) => l.id)), College: LC.etapas.flatMap((e) => e.lecciones.map((l) => l.id)), PRO: LP.etapas.flatMap((e) => e.lecciones.map((l) => l.id)) },
};
export const leccionesDe = (pos: string, n: NombreNivel) => LECCIONES[pos]?.[n] ?? [];
export const bancoDe = (pos: string, n: NombreNivel) => BANCOS[pos]?.[n];
export const info = (n: NombreNivel) => NIVELES.find((x) => x.nombre === n)!;
export const esNivel = (n: string): n is NombreNivel => NIVELES.some((x) => x.nombre === n);

const mezclar = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** Respeta el reparto por tema, prefiere las que no salieron la vez pasada y mezcla preguntas y opciones. */
export function armar(pos: string, n: NombreNivel, usadas: string[]) {
  const b = bancoDe(pos, n);
  if (!b) return null;
  const elegidas: PB[] = [];
  for (const [tema, k] of b.reparto) {
    const del = mezclar(b.banco.filter((x) => x.tema === tema));
    elegidas.push(...[...del.filter((x) => !usadas.includes(x.id)), ...del.filter((x) => usadas.includes(x.id))].slice(0, k));
  }
  return mezclar(elegidas).map((x) => ({ id: x.id, opciones: mezclar(x.opciones) }));
}
export const pregunta = (pos: string, n: NombreNivel, id: string) => bancoDe(pos, n)?.banco.find((x) => x.id === id);

/** Estado de un intento: lo que el servidor guarda (o firma) entre pregunta y pregunta. */
export type EstadoP = { id: string; opciones: string[]; m?: number; e?: string | null; ok?: boolean; s?: number };
export type Resumen = { aciertos: number; total: number; rapidez: number; puntos: number; acredito: boolean; fallas: string[] };

/** Califica una respuesta: fuera de tiempo (con 2 s de gracia por la red) cuenta como sin respuesta. */
export function calificar(pos: string, n: NombreNivel, q: EstadoP, opcion: string | null, ahora: number) {
  const pb = pregunta(pos, n, q.id)!;
  const lim = info(n).segundos;
  const s = q.m ? (ahora - q.m) / 1000 : lim;
  const aTiempo = s <= lim + GRACIA_S;
  const ok = aTiempo && opcion !== null && opcion === pb.opciones[pb.correcta];
  return { q: { ...q, e: aTiempo ? opcion : null, ok, s: Math.min(s, lim) }, correcta: pb.opciones[pb.correcta], porque: pb.porque, leccion: pb.leccion };
}
export function resumir(pos: string, n: NombreNivel, qs: EstadoP[]): Resumen {
  const lim = info(n).segundos, total = qs.length;
  const aciertos = qs.filter((q) => q.ok).length;
  const rapidez = qs.reduce((a, q) => a + (q.ok ? Math.max(0, 1 - (q.s ?? lim) / lim) : 0), 0) / total;
  const puntos = Math.round(info(n).puntos * (0.8 * (aciertos / total) + 0.2 * rapidez) * 100) / 100;
  return { aciertos, total, rapidez, puntos, acredito: aciertos >= Math.ceil(ACREDITA * total), fallas: qs.filter((q) => !q.ok).map((q) => pregunta(pos, n, q.id)!.leccion) };
}

// ——— intento sin sesión: el estado va firmado (su Score solo queda en su aparato) ———
const SECRETO = () => createHmac("sha256", process.env.SUPABASE_SECRET_KEY ?? "").update("football-iq-intento").digest();
const firma = (t: string) => createHmac("sha256", SECRETO()).update(t).digest("base64url");
export type Firmado = { p: string; n: NombreNivel; q: EstadoP[] };
export const firmar = (e: Firmado) => { const t = Buffer.from(JSON.stringify(e)).toString("base64url"); return `${t}.${firma(t)}`; };
export function abrir(token: string): Firmado | null {
  const [t, f] = token.split(".");
  if (!t || !f) return null;
  const a = Buffer.from(firma(t)), b = Buffer.from(f);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try { return JSON.parse(Buffer.from(t, "base64url").toString()); } catch { return null; }
}
