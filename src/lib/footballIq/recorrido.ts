/**
 * Recorrido de Football IQ por niveles (Checo 2026-12-30): una idea por pantalla, dibujo grande,
 * poco texto y palabras nuevas que se tocan. Contenido de QB Infantil: qb_infantil.json (hilo de
 * contenido); dibujos: dibujosInfantil.ts. Juvenil: qb_juvenil.json y dibujosJuvenil.ts.
 */
import INF from "./qb_infantil.json";
import { DIBUJOS, TOQUES, type Blanco, type Dibujo } from "./dibujosInfantil";
import JUV from "./qb_juvenil.json";
import { DIBUJOS_J, TOQUES_J } from "./dibujosJuvenil";
import COL from "./qb_college.json";
import { DIBUJOS_C, TOQUES_C } from "./dibujosCollege";
import PROJ from "./qb_pro.json";
import { DIBUJOS_P, TOQUES_P } from "./dibujosPro";
import type { NombreNivel } from "./niveles";

export const ACREDITA = 0.8; // Checo: se acredita con 80 %
export const POR_INTENTO = 15; // Checo: mínimo 15 preguntas por nivel

export type Pregunta = { id?: string; d?: Dibujo; orden?: number[]; toque?: (b: Blanco) => string | null; pregunta: string; opciones: string[]; correcta: number; porque: string; leccion?: string; tema?: string };
export type Leccion = { id: string; titulo: string; terminos: Record<string, string>; pantallas: { texto: string; d?: Dibujo }[]; preguntas: Pregunta[] };
export type Etapa = { titulo: string; lecciones: Leccion[] };
/** evaluacion: el nivel ya tiene banco (vive en el servidor, con sus respuestas). */
export type Nivel = { nivel: NombreNivel; etapas: Etapa[]; evaluacion: boolean; muestra?: string };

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
  evaluacion: true,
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
  evaluacion: true,
};

// ——— College: qb_college.json (hilo de contenido, sin aprobar); dibujos: dibujosCollege.ts ———
const college: Nivel = {
  nivel: "College",
  etapas: COL.etapas.map((e) => ({
    titulo: e.titulo,
    lecciones: e.lecciones.map((l) => ({
      id: l.id, titulo: l.titulo, terminos: l.terminos as Record<string, string>,
      pantallas: l.pantallas.map((texto, i) => ({ texto, d: DIBUJOS_C[`${l.id}/${i + 1}`] })),
      preguntas: l.preguntas.map((q, i) => ({ ...q, d: DIBUJOS_C[`${l.id}/q${i + 1}`], toque: TOQUES_C[`${l.id}/q${i + 1}`] })),
    })),
  })),
  evaluacion: true,
};

// ——— PRO: qb_pro.json (hilo de contenido, sin aprobar); dibujos: dibujosPro.ts ———
const pro: Nivel = {
  nivel: "PRO",
  etapas: PROJ.etapas.map((e) => ({
    titulo: e.titulo,
    lecciones: e.lecciones.map((l) => ({
      id: l.id, titulo: l.titulo, terminos: l.terminos as Record<string, string>,
      pantallas: l.pantallas.map((texto, i) => ({ texto, d: DIBUJOS_P[`${l.id}/${i + 1}`] })),
      preguntas: l.preguntas.map((q, i) => ({ ...q, d: DIBUJOS_P[`${l.id}/q${i + 1}`], toque: TOQUES_P[`${l.id}/q${i + 1}`] })),
    })),
  })),
  evaluacion: true,
};

export const RECORRIDO_QB: Nivel[] = [infantil, juvenil, college, pro];

const mezclar = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** «Antes» y «Después» van en ese orden y con su letrero (no se barajan). */
export const fijo = (d: Dibujo) => Array.isArray(d) && d[0]?.nombre === "Antes";
/** Respuestas en otro orden, sin perder cuál es la correcta. */
export const barajar = (p: Pregunta): Pregunta => {
  const o = mezclar(p.opciones.map((_, i) => i));
  // Varios dibujos: van en orden al azar (y sin nombre hasta contestar).
  const orden = Array.isArray(p.d) && !fijo(p.d) ? mezclar(p.d.map((_, i) => i)) : undefined;
  return { ...p, orden, opciones: o.map((i) => p.opciones[i]), correcta: o.indexOf(p.correcta) };
};
/** Dibujo y forma de tocar de una pregunta del banco (el texto y las opciones llegan del servidor). */
export const dibujoBanco = (id: string) => ({ d: DIBUJOS[id] ?? DIBUJOS_J[id] ?? DIBUJOS_C[id] ?? DIBUJOS_P[id], toque: TOQUES[id] ?? TOQUES_J[id] ?? TOQUES_C[id] ?? TOQUES_P[id] });
