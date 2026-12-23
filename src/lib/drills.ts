/** Position Drills: 8ª prueba del Combine 40 YRD (Checo 2026-12-10). La califica un coach de posición
 *  con escala de 1 a 5; el promedio suma el 10 % de la puntuación del Combine (Checo 2026-12-18).
 *  Exactamente 3 drills por posición, elegidos y renombrados por Checo (2026-12-23). TE hace los de WR y LB los de DL; en Throw Routes QB y receptor trabajan juntos.
 *  Descripciones resumidas en español de la guía "NFL Regional Combines – Tests and Drills". */
export type Drill = { nombre: string; desc: string };
export type GrupoDrills = { posicion: string; drills: Drill[] };

/** Gráfico de cada drill (guía aprobada por Checo 2026-12-23): public/drills/POS_n.webp, n = orden del drill en su posición. */
export const graficoDrill = (posicion: string, i: number) => `/drills/${posicion.replace("/", "-")}_${i + 1}.webp`;

export const DRILLS_DEFENSIVOS: GrupoDrills[] = [
  { posicion: "DB", drills: [
    { nombre: "Back Pedal, Turn and Catch", desc: "Retrocede en back pedal al menos 10 yardas; a la voz de «Ball» gira rápido, atrapa el pase de frente y sale corriendo con el balón. A derecha e izquierda." },
    { nombre: "W Drill", desc: "Back pedal de 5 yardas y quiebre a 45° hacia un cono, tres veces en forma de W; atrapa en el último cono y corre a la zona de anotación." },
    { nombre: "Close and Speed Turn", desc: "Back pedal de 5 yardas, planta y cierra 10 yardas al cono; luego gira y defiende el pase profundo hasta atraparlo." },
  ] },
  { posicion: "LB", drills: [
    { nombre: "Pass Rush", desc: "Desde 3 puntos, técnica Rip contra dos dummies de pie; tras el último dummy quiebra a 90° hacia el lado contrario y corre hasta los conos. A ambos lados." },
    { nombre: "Front Reaction", desc: "Desde el suelo a 5–7 yardas de la línea, sigue la dirección del coach (wave) y termina con reacción hacia adelante y sprint de 10 yardas." },
    { nombre: "4 Bag", desc: "Desde el suelo se levanta, cruza lateral cuatro costales de ida y vuelta, los rodea en back pedal y explota hacia el coach, que lo redirige a los conos." },
  ] },
  { posicion: "DL", drills: [
    { nombre: "Pass Rush", desc: "Desde 3 puntos, técnica Rip contra dos dummies de pie; tras el último dummy quiebra a 90° hacia el lado contrario y corre hasta los conos. A ambos lados." },
    { nombre: "Front Reaction", desc: "Desde el suelo a 5–7 yardas de la línea, sigue la dirección del coach (wave) y termina con reacción hacia adelante y sprint de 10 yardas." },
    { nombre: "4 Bag", desc: "Desde el suelo se levanta, cruza lateral cuatro costales de ida y vuelta, los rodea en back pedal y explota hacia el coach, que lo redirige a los conos." },
  ] },
];

export const DRILLS_OFENSIVOS: GrupoDrills[] = [
  { posicion: "QB", drills: [
    { nombre: "Pocket Movement", desc: "Drop de 5 pasos y se mueve en el pocket adelante, atrás y a los lados según indica el coach; a la voz de «Ball» lanza al blanco." },
    { nombre: "3-5 Drop Step", desc: "Drop de 3 pasos y lanza al blanco; repite con drop de 5 pasos." },
    { nombre: "Throw Routes", desc: "El QB lanza y el WR o TE corre la ruta y atrapa; se evalúa a los dos. Rutas de receptor: slant, out, curl y go." },
  ] },
  { posicion: "RB/FB", drills: [
    { nombre: "Tackle Reaction", desc: "Recibe el balón en la mano, salta 4 vallas a nivel de piso, corta al lado contrario del dummy y termina con sprint de 20 yardas." },
    { nombre: "Pitch", desc: "Recibe el pitch, corre a la banda para zigzaguear entre 5 conos cambiando el balón de brazo y sale con sprint de 20 yardas." },
    { nombre: "Pass Route", desc: "Ruta flat: una a la derecha y una a la izquierda." },
  ] },
  { posicion: "WR", drills: [
    { nombre: "Over Shoulder Catch", desc: "Sale en línea recta; a las 10 yardas, a la voz de «Ball», voltea y se ajusta al pase por encima de cualquiera de los hombros." },
    { nombre: "Gauntlet", desc: "Tras dos recepciones iniciales cruza el campo atrapando pases alternados de lanzadores a ambos lados, de ida y de vuelta." },
    { nombre: "Throw Routes", desc: "El QB lanza y el WR o TE corre la ruta y atrapa; se evalúa a los dos. Rutas de receptor: slant, out, curl y go." },
  ] },
  { posicion: "TE", drills: [
    { nombre: "Over Shoulder Catch", desc: "Sale en línea recta; a las 10 yardas, a la voz de «Ball», voltea y se ajusta al pase por encima de cualquiera de los hombros." },
    { nombre: "Gauntlet", desc: "Tras dos recepciones iniciales cruza el campo atrapando pases alternados de lanzadores a ambos lados, de ida y de vuelta." },
    { nombre: "Throw Routes", desc: "El QB lanza y el WR o TE corre la ruta y atrapa; se evalúa a los dos. Rutas de receptor: slant, out, curl y go." },
  ] },
  { posicion: "OL", drills: [
    { nombre: "Pass Pro Mirror", desc: "En postura de protección, refleja los movimientos de un coach con el balón en la mano, que le indica hacia dónde moverse; al grito de «Go» corre hacia el coach y lo rebasa." },
    { nombre: "Long Pull", desc: "Desde 3 puntos, drop step y jala pegado a la línea ofensiva, sin irse hacia atrás, hasta atacar el gap C. A derecha e izquierda." },
    { nombre: "Pass Pro Rush", desc: "En postura de 2 o 3 puntos, retrocede con kick-step de protección; un coach llega con un dummy y el OL lo bloquea con las manos. A ambos lados." },
  ] },
];

/** Drills que le tocan a cada posición del catálogo (DL = DT/DE; DB = CB/S/DB). */
export function drillsDePosicion(posicion: string | null | undefined): { grupo: string; drills: Drill[] } | null {
  if (!posicion) return null;
  const p = posicion.toUpperCase();
  const g = (nombre: string) => [...DRILLS_DEFENSIVOS, ...DRILLS_OFENSIVOS].find((x) => x.posicion === nombre)?.drills ?? [];
  if (["CB", "S", "DB"].includes(p)) return { grupo: "DB", drills: g("DB") };
  if (p === "LB") return { grupo: "LB", drills: g("LB") };
  if (["DT", "DE", "DL"].includes(p)) return { grupo: "DL", drills: g("DL") };
  if (p === "QB") return { grupo: "QB", drills: g("QB") };
  if (["RB", "FB"].includes(p)) return { grupo: "RB/FB", drills: g("RB/FB") };
  if (p === "WR") return { grupo: "WR", drills: g("WR") };
  if (p === "TE") return { grupo: "TE", drills: g("TE") };
  if (p.startsWith("OL")) return { grupo: "OL", drills: g("OL") };
  return null;
}
