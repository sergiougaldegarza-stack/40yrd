/**
 * Diagramas de Football IQ en unidades del dibujo (no yardas reales): x = de izquierda a derecha,
 * 0 al centro; y = distancia detrás de la línea de golpeo (ofensiva hacia abajo, defensa con y negativa).
 * Las separaciones de la línea están exageradas para que se lea en celular.
 */
export type Jugador = { t: string; x: number; y: number; tipo?: "ol" | "of" | "de"; balon?: boolean; lee?: boolean };
/** foco: etiquetas de jugadores que se resaltan (los demás se atenúan); resaltaGap: un gap grande. */
/** Trazo: ruta de pase, carrera (con balón), opción del QB o bloqueo (termina en barra). */
export type Trazo = { tipo: "pase" | "carrera" | "opcion" | "bloqueo" | "defensa" | "balon"; p: [number, number][]; etiqueta?: string };
/** Marca: punto dorado con texto opcional; Zona: rectángulo sombreado. */
export type Marca = { x: number; y: number; texto?: string };
export type Zona = { x: number; y: number; w: number; h: number; color?: string };
export type Diagrama = { nombre: string; nivel: string; nota: string; jugadores: Jugador[]; gaps?: boolean; trazos?: Trazo[]; clave?: string; foco?: string[]; resaltaGap?: string; zoom?: boolean;
  /** apaga: índices de jugadores atenuados; sinLetras: fichas sin texto; ocultaGaps: gaps que no se dibujan. */
  marcas?: Marca[]; zonas?: Zona[]; sinLetras?: boolean; apaga?: number[]; gapsLado?: 1 | -1; resaltaGaps?: string[]; gapsOcultos?: boolean;
  /** marcador: tablero del partido (parte del dibujo, no la barra de la evaluación). */
  marcador?: { tu: number; rival: number; reloj: string; corre?: boolean; nota?: string } };
/* resaltaGaps: "B" resalta los dos lados; "B+" solo el derecho y "B-" solo el izquierdo. gapsOcultos: sin letras (para preguntas). */

export const S = 2.7; // separación entre linieros
export const linea: Jugador[] = [
  { t: "T", x: -2 * S, y: 0, tipo: "ol" }, { t: "G", x: -S, y: 0, tipo: "ol" }, { t: "C", x: 0, y: 0, tipo: "ol", balon: true },
  { t: "G", x: S, y: 0, tipo: "ol" }, { t: "T", x: 2 * S, y: 0, tipo: "ol" },
];
export const te = (lado: 1 | -1, t = "TE"): Jugador => ({ t, x: lado * 3 * S, y: 0.3 });
export const qbCentro: Jugador = { t: "QB", x: 0, y: 2.9 };
export const qbEscopeta: Jugador = { t: "QB", x: 0, y: 6 };
export const of = (t: string, x: number, y: number): Jugador => ({ t, x, y });
export const de = (t: string, x: number, y: number, lee = false): Jugador => ({ t, x, y, tipo: "de", lee });
export const ABIERTO = 19, SLOT = 12.5;

export const DIAGRAMA_GAPS: Diagrama = {
  nombre: "Gaps A, B, C y D", nivel: "Infantil", nota: "Cada gap es el espacio entre dos bloqueadores. Se nombran igual de los dos lados.",
  gaps: true, jugadores: [...linea, te(1), te(-1), qbCentro],
};

export const FORMACIONES: Diagrama[] = [
  { nombre: "I", nivel: "Infantil", nota: "QB, FB y RB en fila detrás del C. El lado fuerte es el del TE.",
    jugadores: [...linea, te(1), qbCentro, of("FB", 0, 5.8), of("RB", 0, 8.7), of("X", -ABIERTO, 0.3), of("Z", ABIERTO - 2, 1.4)] },
  { nombre: "Wing T", nivel: "Infantil", nota: "Un wingback pegado por fuera del TE; FB detrás del QB y un HB del otro lado.",
    jugadores: [...linea, te(1), qbCentro, of("WB", 3 * S + 2.9, 2), of("FB", 0, 5.8), of("HB", -S * 1.3, 5.8), of("SE", -ABIERTO + 3, 0.3)] },
  { nombre: "Double Wing", nivel: "Infantil", nota: "Dos TE y dos wingbacks, uno de cada lado: la formación es igual a los dos lados.",
    jugadores: [...linea, te(1), te(-1), qbCentro, of("WB", 3 * S + 2.9, 2), of("WB", -3 * S - 2.9, 2), of("FB", 0, 5.8)] },
  { nombre: "Pro Set", nivel: "Juvenil", nota: "Dos backs uno junto al otro detrás del QB, un TE y dos receptores abiertos.",
    jugadores: [...linea, te(1), qbCentro, of("FB", -2.3, 6), of("RB", 2.3, 6), of("X", -ABIERTO, 0.3), of("Z", ABIERTO - 2, 1.4)] },
  { nombre: "Single-back", nivel: "Juvenil", nota: "Un solo RB detrás del QB y tres receptores: dos de un lado, uno del otro.",
    jugadores: [...linea, te(1), qbCentro, of("RB", 0, 7), of("X", -ABIERTO, 0.3), of("H", -SLOT, 1.4), of("Z", ABIERTO - 2, 1.4)] },
  { nombre: "Shotgun 2x2", nivel: "Juvenil", nota: "QB a unas 5 yardas y dos receptores de cada lado.",
    jugadores: [...linea, qbEscopeta, of("RB", 3.4, 6), of("X", -ABIERTO, 0.3), of("H", -SLOT, 1.4), of("Y", SLOT, 1.4), of("Z", ABIERTO, 0.3)] },
  { nombre: "Trips 3x1", nivel: "College", nota: "Tres receptores de un lado y uno del otro: ese lado queda sobrecargado.",
    jugadores: [...linea, qbEscopeta, of("RB", -3.4, 6), of("X", -ABIERTO, 0.3), of("Y", 3 * S + 1.5, 1.4), of("H", SLOT + 1, 1.4), of("Z", ABIERTO, 0.3)] },
  { nombre: "Bunch", nivel: "College", nota: "Tres receptores muy juntos en triángulo: cuesta cubrirlos sin chocar.",
    jugadores: [...linea, qbEscopeta, of("RB", -3.4, 6), of("X", -ABIERTO, 0.3), of("Z", 12, 0.3), of("Y", 10.4, 2.8), of("H", 13.6, 2.8)] },
  { nombre: "Empty", nivel: "College", nota: "Nadie junto al QB: cinco receptores repartidos en el campo.",
    jugadores: [...linea, qbEscopeta, of("X", -ABIERTO, 0.3), of("H", -SLOT, 1.4), of("F", 3 * S + 1.5, 1.4), of("Y", SLOT + 1, 1.4), of("Z", ABIERTO, 0.3)] },
  { nombre: "Personal 11", nivel: "PRO", nota: "1 RB y 1 TE, así que hay 3 receptores. Es el grupo más común.",
    jugadores: [...linea, te(1), qbEscopeta, of("RB", -3.4, 6), of("X", -ABIERTO, 0.3), of("H", -SLOT, 1.4), of("Z", ABIERTO - 1, 1.4)] },
  { nombre: "Personal 12", nivel: "PRO", nota: "1 RB y 2 TE: la ofensiva puede correr o pasar sin cambiar de grupo.",
    jugadores: [...linea, te(1, "Y"), te(-1, "TE"), qbCentro, of("RB", 0, 7), of("X", -ABIERTO, 1.4), of("Z", ABIERTO - 1, 1.4)] },
  { nombre: "Personal 21", nivel: "PRO", nota: "2 RB y 1 TE: con FB en el campo, la defensa espera más carrera.",
    jugadores: [...linea, te(1), qbCentro, of("FB", 1.6, 5.8), of("RB", 0, 8.7), of("X", -ABIERTO, 0.3), of("Z", ABIERTO - 2, 1.4)] },
];

/** Regla del football: 11 jugadores y al menos 7 en la línea de golpeo (y ≤ 0.5). */
export const enLinea = (d: Diagrama) => d.jugadores.filter((j) => j.tipo !== "de" && j.y <= 0.5).length;

/** Muestra del Playbook: una de pase y una de carrera (Checo 2026-12-30). */
export const JUGADAS_MUESTRA: Diagrama[] = [
  {
    nombre: "Smash contra Cover 2", nivel: "Juvenil", clave: "Lee al CB de tu derecha: si se queda corto, lanza la corner; si se hunde, la ruta corta.",
    nota: "Los de afuera corren una ruta corta (hitch) y los de adentro una corner. El CB no puede cubrir las dos.",
    jugadores: [...linea, qbEscopeta, of("RB", 3.4, 6), of("X", -ABIERTO, 0.3), of("H", -SLOT, 1.4), of("Y", SLOT, 1.4), of("Z", ABIERTO, 0.3),
      de("DE", -2.5 * S, -2.4), de("DT", -0.5 * S, -2.4), de("DT", 0.5 * S, -2.4), de("DE", 2.5 * S, -2.4),
      de("W", -6, -6), de("M", 0, -6.5), de("S", 6, -6), de("CB", -ABIERTO + 1, -5), de("CB", ABIERTO - 1, -5, true), de("S", -10, -13), de("S", 10, -13)],
    trazos: [
      { tipo: "pase", p: [[-ABIERTO, 0.3], [-ABIERTO, -5], [-ABIERTO + 1.2, -4.2]] },
      { tipo: "pase", p: [[ABIERTO, 0.3], [ABIERTO, -5], [ABIERTO - 1.2, -4.2]] },
      { tipo: "pase", p: [[-SLOT, 1.4], [-SLOT, -9], [-ABIERTO + 1, -13.5]] },
      { tipo: "pase", p: [[SLOT, 1.4], [SLOT, -9], [ABIERTO - 1, -13.5]] },
    ],
  },
  {
    nombre: "Zone read contra 4-2-5", nivel: "College", clave: "Lee al DE que nadie bloquea: si cierra hacia el RB, quédate el balón; si espera, entrega.",
    nota: "La línea bloquea por zona hacia la derecha y deja libre al DE del lado contrario. El QB decide con él.",
    jugadores: [...linea, te(1), qbEscopeta, of("RB", -3.4, 6), of("X", -ABIERTO, 0.3), of("H", -SLOT, 1.4), of("Z", ABIERTO - 1, 1.4),
      de("DE", -2.6 * S, -2.4, true), de("DT", -0.6 * S, -2.4), de("DT", 1.2 * S, -2.4), de("DE", 3.4 * S, -2.4),
      de("LB", -2.5, -6.5), de("LB", 3.5, -6.5), de("N", -SLOT, -5), de("CB", -ABIERTO + 1, -6), de("CB", ABIERTO - 2, -6), de("S", -8, -12), de("S", 8, -12)],
    trazos: [
      { tipo: "bloqueo", p: [[-2 * S, 0], [-0.9 * S, -1.6]] }, { tipo: "bloqueo", p: [[-S, 0], [-2.5, -5]] },
      { tipo: "bloqueo", p: [[0, 0], [1.1 * S, -1.6]] }, { tipo: "bloqueo", p: [[S, 0], [3.5, -5]] },
      { tipo: "bloqueo", p: [[2 * S, 0], [3.2 * S, -1.6]] }, { tipo: "bloqueo", p: [[3 * S, 0.3], [3.6 * S, -1.4]] },
      { tipo: "carrera", p: [[-3.4, 6], [-0.5, 4.6], [2.2, 1.5], [3.4, -3]] },
      { tipo: "opcion", p: [[0, 6], [-4, 5], [-9, 2], [-12, -2]] },
    ],
  },
];
