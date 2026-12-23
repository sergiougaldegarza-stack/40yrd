/** Position Drills: 8ª prueba del Combine 40 YRD (Checo 2026-12-10). La califica un coach de posición
 *  con escala de 1 a 5; el promedio suma el 10 % de la puntuación del Combine (Checo 2026-12-18).
 *  Exactamente 3 drills por posición, elegidos y renombrados por Checo (2026-12-23).
 *  Descripciones resumidas en español de la guía "NFL Regional Combines – Tests and Drills". */
export type Drill = { nombre: string; desc: string };
export type GrupoDrills = { posicion: string; drills: Drill[] };

export const DRILLS_DEFENSIVOS: GrupoDrills[] = [
  { posicion: "DB", drills: [
    { nombre: "Back Pedal, Turn and Catch", desc: "Retrocede en back pedal al menos 10 yardas; a la voz de «Ball» gira rápido, atrapa el pase de frente y sale corriendo con el balón. A derecha e izquierda." },
    { nombre: "W", desc: "Back pedal de 5 yardas y quiebre a 45° hacia un cono, tres veces en forma de W; atrapa en el último cono y corre a la zona de anotación." },
    { nombre: "Close and Speed Turn", desc: "Back pedal de 5 yardas, planta y cierra 10 yardas al cono; luego gira y defiende el pase profundo hasta atraparlo." },
  ] },
  { posicion: "LB", drills: [
    { nombre: "4 Bag", desc: "Entra a 45° a cuatro costales: los rodea con desplazamiento lateral y back pedal, los cruza de regreso y golpea con las manos (shiver) antes de salir a 45°." },
    { nombre: "Pass Rush", desc: "Contra un dummy de pie a 4–5 yardas del balón: técnica Swim por la derecha y Rip por la izquierda, y sigue la carga al pasador." },
    { nombre: "Back Pedal and React", desc: "Retrocede a la señal, rompe hacia donde indica el coach e intercepta el pase acelerando al final." },
  ] },
  { posicion: "DL", drills: [
    { nombre: "4 Bag", desc: "Desde el suelo se levanta, cruza lateral cuatro costales de ida y vuelta, los rodea en back pedal y explota hacia el coach, que lo redirige a los conos." },
    { nombre: "Pass Rush", desc: "Desde 3 puntos, técnica Rip contra dos dummies de pie y sprint por la línea hasta los conos. A ambos lados." },
    { nombre: "Front Reaction", desc: "Desde el suelo a 5–7 yardas de la línea, sigue la dirección del coach (wave) y termina con reacción hacia adelante y sprint de 10 yardas." },
  ] },
];

export const DRILLS_OFENSIVOS: GrupoDrills[] = [
  { posicion: "QB", drills: [
    { nombre: "Pocket Movement", desc: "Drop de 5 pasos y se mueve en el pocket adelante, atrás y a los lados según indica el coach; a la voz de «Ball» lanza al blanco." },
    { nombre: "3-5 Drop Step", desc: "Cuatro drops con lanzamiento al blanco: 3 pasos, 5 pasos rápido, 5 pasos amplio y 7 pasos." },
    { nombre: "Throw Routes", desc: "Lanza el árbol de rutas: slant, out, in, curl, go, corner-post y out profundo con drop de 7 pasos." },
  ] },
  { posicion: "RB/FB", drills: [
    { nombre: "Tackle Reaction", desc: "Recibe el hand-off, cruza cuatro costales y corta al lado contrario de hacia donde el coach inclina el dummy; termina con sprint de 20 yardas." },
    { nombre: "Pitch", desc: "Recibe el pitch, zigzaguea entre 5 conos cambiando el balón de brazo correctamente y sale con sprint de 20 yardas." },
    { nombre: "Pass Route", desc: "Rutas de corredor: flat, Texas, corner, wheel y flair." },
  ] },
  { posicion: "WR", drills: [
    { nombre: "Sideline Pass", desc: "Corre al cono de quiebre y luego a la banda; atrapa el pase y apoya ambos pies dentro antes de salir del campo." },
    { nombre: "Over Shoulder Pass", desc: "Sale en línea recta; a las 10 yardas, a la voz de «Ball», voltea y se ajusta al pase por encima de cualquiera de los hombros." },
    { nombre: "Pass Routes", desc: "Rutas de receptor: slant, out, in, go, curl y post-corner." },
  ] },
  { posicion: "TE", drills: [
    { nombre: "Over Shoulder Pass", desc: "Sale en línea recta; a las 10 yardas, a la voz de «Ball», voltea y se ajusta al pase por encima de cualquiera de los hombros." },
    { nombre: "Pass Routes", desc: "Rutas de tight end: flat, in, hook, wheel y corner." },
    { nombre: "Block Explosion", desc: "Explota contra un costal grande y pesado simulando un bloqueo; se califica la flexión y la explosión de cadera." },
  ] },
  { posicion: "OL", drills: [
    { nombre: "Mirror", desc: "Desde el suelo, al silbato se levanta y se mueve lateral, adelante y atrás según el balón del coach; termina con sprint de 10 yardas." },
    { nombre: "Long Pull", desc: "Desde 3 puntos, drop step y jala rodeando conos hasta los números. A derecha e izquierda." },
    { nombre: "Pass Pro Mirror", desc: "Entre dos conos a 6 yardas, refleja los movimientos laterales del DL en postura de protección, sin contacto." },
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
