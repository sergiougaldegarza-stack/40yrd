/**
 * Recorrido de Football IQ por niveles (Checo 2026-12-30): una idea por pantalla, dibujo grande,
 * poco texto y palabras nuevas que se tocan. Contenido de QB Infantil: qb_infantil.json (hilo de
 * contenido); dibujos: dibujosInfantil.ts. Juvenil: qb_juvenil.json y dibujosJuvenil.ts.
 */
import INF from "./qb_infantil.json";
import { DIBUJOS, TOQUES, type Blanco, type Dibujo } from "./dibujosInfantil";
import JUV from "./qb_juvenil.json";
import { DIBUJOS_J, TOQUES_J } from "./dibujosJuvenil";
import type { NombreNivel } from "./niveles";

export const ACREDITA = 0.8; // Checo: se acredita con 80 %
export const POR_INTENTO = 15; // Checo: mínimo 15 preguntas por nivel

export type Pregunta = { id?: string; d?: Dibujo; orden?: number[]; toque?: (b: Blanco) => string | null; pregunta: string; opciones: string[]; correcta: number; porque: string; leccion?: string; tema?: string };
export type Leccion = { id: string; titulo: string; terminos: Record<string, string>; pantallas: { texto: string; d?: Dibujo }[]; preguntas: Pregunta[] };
export type Etapa = { titulo: string; lecciones: Leccion[] };
export type Nivel = { nivel: NombreNivel; etapas: Etapa[]; banco: Pregunta[]; reparto: [string, number][]; muestra?: string };

const infantil: Nivel = {
  nivel: "Infantil",
  etapas: INF.etapas.map((e) => ({
    titulo: e.titulo,
    lecciones: e.lecciones.map((l) => ({
      id: l.id, titulo: l.titulo, terminos: l.terminos as Record<string, string>,
      pantallas: l.pantallas.map((texto, i) => ({ texto, d: DIBUJOS[`${l.id}/${i + 1}`] })),
      preguntas: l.preguntas.map((q, i) => ({ ...q, d: DIBUJOS[`${l.id}/q${i + 1}`], toque: TOQUES[`${l.id}/q${i + 1}`] })),
    })),
  })),
  banco: INF.banco.map((b) => ({ ...b, d: DIBUJOS[b.id], toque: TOQUES[b.id] })),
  reparto: INF.reparto as [string, number][],
};

// ——— Juvenil: qb_juvenil.json (hilo de contenido); dibujos: dibujosJuvenil.ts ———
const juvenil: Nivel = {
  nivel: "Juvenil",
  etapas: JUV.etapas.map((e) => ({
    titulo: e.titulo,
    lecciones: e.lecciones.map((l) => ({
      id: l.id, titulo: l.titulo, terminos: l.terminos as Record<string, string>,
      pantallas: l.pantallas.map((texto, i) => ({ texto, d: DIBUJOS_J[`${l.id}/${i + 1}`] })),
      preguntas: l.preguntas.map((q, i) => ({ ...q, d: DIBUJOS_J[`${l.id}/q${i + 1}`], toque: TOQUES_J[`${l.id}/q${i + 1}`] })),
    })),
  })),
  banco: JUV.banco.map((b) => ({ ...b, d: DIBUJOS_J[b.id], toque: TOQUES_J[b.id] })),
  reparto: JUV.reparto as [string, number][],
};

export const RECORRIDO_QB: Nivel[] = [infantil, juvenil];

const mezclar = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** Respuestas en otro orden, sin perder cuál es la correcta. */
export const barajar = (p: Pregunta): Pregunta => {
  const o = mezclar(p.opciones.map((_, i) => i));
  // Varios dibujos: van en orden al azar (y sin nombre hasta contestar).
  const orden = Array.isArray(p.d) ? mezclar(p.d.map((_, i) => i)) : undefined;
  return { ...p, orden, opciones: o.map((i) => p.opciones[i]), correcta: o.indexOf(p.correcta) };
};
/** Un intento: respeta el reparto por tema, prefiere las que no salieron antes y mezcla todo. */
export function armarIntento(nv: Nivel, usadas: string[]): Pregunta[] {
  const elegidas: Pregunta[] = [];
  for (const [tema, n] of nv.reparto) {
    const del = mezclar(nv.banco.filter((b) => b.tema === tema));
    elegidas.push(...[...del.filter((b) => !usadas.includes(b.id!)), ...del.filter((b) => usadas.includes(b.id!))].slice(0, n));
  }
  return mezclar(elegidas).map(barajar);
}
