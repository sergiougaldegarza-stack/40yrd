/**
 * Recorrido de Football IQ por niveles (Checo 2026-12-30): una idea por pantalla, dibujo grande,
 * poco texto y palabras nuevas que se tocan. Contenido de QB Infantil: qb_infantil.json (hilo de
 * contenido); dibujos: dibujosInfantil.ts. Juvenil: solo la lista y Smash como muestra.
 */
import INF from "./qb_infantil.json";
import { DIBUJOS, TOQUES, type Blanco, type Dibujo } from "./dibujosInfantil";
import { ABIERTO, linea, of, qbEscopeta, JUGADAS_MUESTRA } from "./formaciones";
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

// ——— Juvenil: orden del hilo de contenido; Smash (J17) dibujada como muestra ———
const TITULOS_J = ["Situación", "Pro Set y Single-back", "Shotgun 2x2", "Frentes 4-3 y 3-4", "Curl completo, hitch y dig", "Corner y post", "Inside y outside zone", "Power y counter",
  "Contar safeties", "Cover 1", "Cover 3", "Cover 2", "El defensor que decide", "Jugada: Slant-flat", "Jugada: Curl-flat", "Jugada: Stick", "Jugada: Smash", "Jugada: Boot", "Jugada: Draw", "Jugada: Veer"];
const smash = JUGADAS_MUESTRA[0];
const sh = [...linea, qbEscopeta, of("RB", 3.4, 6), of("WR", -ABIERTO, 0.3), of("WR", -12.5, 1.4), of("WR", 12.5, 1.4), of("WR", ABIERTO, 0.3)];
const J17: Leccion = {
  id: "J17", titulo: "Jugada: Smash",
  terminos: { shotgun: "El QB se para a unas 5 yardas del centro y recibe el snap por el aire.", "Cover 2": "Dos safeties al fondo; cada uno cuida una mitad del campo.", hitch: "Ruta corta: sube unas yardas y voltea hacia el QB.", corner: "Ruta que sube y se va en diagonal hacia la esquina, por detrás del esquinero." },
  pantallas: [
    { d: { nombre: "Shotgun 2x2", nivel: "Juvenil", nota: "", jugadores: sh, foco: ["QB"] }, texto: "Juegas en shotgun, con dos receptores de cada lado." },
    { d: { ...smash, trazos: [], clave: undefined, foco: ["S"] }, texto: "La defensa juega Cover 2: dos safeties al fondo, uno por mitad." },
    { d: { ...smash, clave: undefined, foco: ["CB"] }, texto: "Los de afuera corren hitch y los de adentro corner. El esquinero no puede cubrir las dos." },
    { d: { ...smash, clave: undefined }, texto: "Mira al esquinero: si se queda corto, lanza la corner; si se hunde, el hitch." },
  ],
  preguntas: [],
};
const juvenil: Nivel = {
  nivel: "Juvenil", muestra: "J17", banco: [], reparto: [],
  etapas: [{ titulo: "Juvenil", lecciones: TITULOS_J.map((t, i) => (i === 16 ? J17 : { id: `J${i + 1}`, titulo: t, terminos: {}, pantallas: [], preguntas: [] })) }],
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
