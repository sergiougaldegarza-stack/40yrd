/** Position Drills: 8ª prueba del Combine 40 YRD (Checo 2026-12-10). La califica un coach de posición
 *  con escala de 1 a 5; por ahora NO entra en la puntuación ni en los rankings.
 *  Descripciones resumidas en español de la guía "NFL Regional Combines – Tests and Drills". */
export type Drill = { nombre: string; desc: string };
export type GrupoDrills = { posicion: string; drills: Drill[] };

export const DRILLS_DEFENSIVOS: GrupoDrills[] = [
  { posicion: "DB", drills: [
    { nombre: "Receiving Line Drill", desc: "Recepciones en movimiento sobre una línea para medir manos y control del balón." },
    { nombre: "Back Pedal, Turn and Catch", desc: "Retrocede en back pedal al menos 10 yardas; a la voz de «Ball» gira rápido, atrapa el pase de frente y sale corriendo con el balón. A derecha e izquierda." },
    { nombre: "“W” Drill", desc: "Back pedal de 5 yardas y quiebre a 45° hacia un cono, tres veces en forma de W; atrapa en el último cono y corre a la zona de anotación." },
    { nombre: "Back Pedal, Weave, 90 Degree and Catch", desc: "Retrocede zigzagueando según indica el coach con el balón; cuando lo baja a un lado, quiebra a 45°, atrapa y sale corriendo." },
    { nombre: "Back Pedal and Transition 45 Degree Reaction", desc: "Retrocede a la señal y reacciona al balón en el aire con un giro rápido o «wheel». A derecha e izquierda." },
    { nombre: "Close and Speed Turn Drill", desc: "Back pedal de 5 yardas, planta y cierra 10 yardas al cono; luego gira y defiende el pase profundo hasta atraparlo." },
    { nombre: "Back Pedal, Break Forward, Speed Turn and Catch", desc: "Retrocede 10 yardas o más, rompe hacia adelante a la señal y, cuando el coach arma el pase, gira y corre como cubriendo una ruta Go para atrapar el pase largo." },
  ] },
  { posicion: "LB", drills: [
    { nombre: "4-Bag Agility Drill", desc: "Entra a 45° a cuatro costales: los rodea con desplazamiento lateral y back pedal, los cruza de regreso y golpea con las manos (shiver) antes de salir a 45°." },
    { nombre: "Wave Drill", desc: "Desde parado, retrocede, se desplaza lateral o avanza según indica el coach, y termina con un sprint al recibir la señal." },
    { nombre: "90 Degree Catch Drill", desc: "Back pedal y quiebres a 90° a derecha o izquierda según el balón del coach; cuando arma el pase, quiebra a 45° y atrapa." },
    { nombre: "Pass Rush L & R", desc: "Contra un dummy de pie a 4–5 yardas del balón: técnica Swim por la derecha y Rip por la izquierda, y sigue la carga al pasador." },
    { nombre: "Back Pedal", desc: "Retrocede a la señal, gira y ataca a 45°, y regresa al balón para interceptar el pase." },
    { nombre: "Back Pedal and React", desc: "Retrocede a la señal, rompe hacia donde indica el coach e intercepta el pase acelerando al final." },
  ] },
  { posicion: "DL", drills: [
    { nombre: "Punch, Hand, Shiver Drill", desc: "Desde 3 puntos, alterna golpe a dos manos al escudo y shiver a los costales moviéndose a la derecha y luego a la izquierda; cierra con sprint de 10 yardas." },
    { nombre: "Body Control Drill", desc: "Arranca desde 3 puntos hacia el coach; cuando señala un lado, frena, se acomoda y sale por el pasillo de conos. Una a cada lado." },
    { nombre: "4-Bag COD Drill", desc: "Desde el suelo se levanta, cruza lateral cuatro costales de ida y vuelta, los rodea en back pedal y explota hacia el coach, que lo redirige a los conos." },
    { nombre: "Pass Rush L & R", desc: "Desde 3 puntos, técnica Rip contra dos dummies de pie y sprint por la línea hasta los conos. A ambos lados." },
    { nombre: "Front Wave Drill and Lateral Reaction", desc: "Desde el suelo a 5–7 yardas de la línea, sigue la dirección del coach (wave) y termina con reacción hacia adelante y sprint de 10 yardas." },
  ] },
];

export const DRILLS_OFENSIVOS: GrupoDrills[] = [
  { posicion: "QB", drills: [
    { nombre: "Pocket Movement", desc: "Drop de 5 pasos y se mueve en el pocket adelante, atrás y a los lados según indica el coach; a la voz de «Ball» lanza al blanco." },
    { nombre: "3-5-5-7 Step Drops/Throws", desc: "Cuatro drops con lanzamiento al blanco: 3 pasos, 5 pasos rápido, 5 pasos amplio y 7 pasos." },
    { nombre: "7 Step Roll Out, Right and Left", desc: "Drop de 7 pasos, sale rodando a un lado y lanza a un receptor fijo. A izquierda y derecha." },
    { nombre: "Throw Routes to Receivers", desc: "Lanza el árbol de rutas: slant, out, in, curl, go, corner-post y out profundo con drop de 7 pasos." },
  ] },
  { posicion: "RB/FB", drills: [
    { nombre: "Off-tackle Reaction", desc: "Recibe el hand-off, cruza cuatro costales y corta al lado contrario de hacia donde el coach inclina el dummy; termina con sprint de 20 yardas." },
    { nombre: "Change of Direction (COD) Pitch Drill", desc: "Recibe el pitch, zigzaguea entre 5 conos cambiando el balón de brazo correctamente y sale con sprint de 20 yardas." },
    { nombre: "Blast Read", desc: "Recibe el hand-off, acelera al costal y corta a donde indica el coach; rodea el cono y acelera campo arriba." },
    { nombre: "Find the Ball Drill", desc: "Corre lateral de cono a cono atrapando tres pases a mitad del recorrido; tras el tercero gira y corre campo arriba." },
    { nombre: "Pass Routes", desc: "Rutas de corredor: flat, Texas, corner, wheel y flair." },
  ] },
  { posicion: "WR/TE", drills: [
    { nombre: "Sideline Tap-Tap Drill", desc: "Corre al cono de quiebre y luego a la banda; atrapa el pase y apoya ambos pies dentro antes de salir del campo." },
    { nombre: "Over Shoulder Catch Drill", desc: "Sale en línea recta; a las 10 yardas, a la voz de «Ball», voltea y se ajusta al pase por encima de cualquiera de los hombros." },
    { nombre: "Multiple Catch/Gauntlet Drill", desc: "Tras dos recepciones iniciales cruza el campo atrapando pases alternados de lanzadores a ambos lados, de ida y de vuelta." },
    { nombre: "Pass Routes", desc: "Rutas de receptor: slant, out, in, go, curl y post-corner (TE: flat, in, hook, wheel y corner)." },
  ] },
  { posicion: "TE", drills: [
    { nombre: "Block Explosion", desc: "Explota contra un costal grande y pesado simulando un bloqueo; se califica la flexión y la explosión de cadera." },
  ] },
  { posicion: "OL", drills: [
    { nombre: "COD Wave Drill", desc: "Desde el suelo, al silbato se levanta y se mueve lateral, adelante y atrás según el balón del coach; termina con sprint de 10 yardas." },
    { nombre: "Long Pull", desc: "Desde 3 puntos, drop step y jala rodeando conos hasta los números. A derecha e izquierda." },
    { nombre: "Short Pull Power", desc: "En pareja: el centro bloquea abajo y el liniero jala al hueco contrario para bloquear un escudo que simula al LB, empujando hasta el silbato." },
    { nombre: "Pass Pro Mirror", desc: "Entre dos conos a 6 yardas, refleja los movimientos laterales del DL en postura de protección, sin contacto." },
    { nombre: "Pass Pro Rush L & R", desc: "En postura de 2 o 3 puntos, hace kick-step de protección y enfrenta la carga del DL. A ambos lados." },
    { nombre: "Drop and Flip Drill", desc: "Hace drops girando la cadera cuatro veces según indica el coach y luego sale en sprint campo arriba." },
  ] },
];

/** Drills que le tocan a cada posición del catálogo (DL = DT/DE; DB = CB/S/DB; TE hace los de WR/TE y los propios). */
export function drillsDePosicion(posicion: string | null | undefined): { grupo: string; drills: Drill[] } | null {
  if (!posicion) return null;
  const p = posicion.toUpperCase();
  const g = (nombre: string) => [...DRILLS_DEFENSIVOS, ...DRILLS_OFENSIVOS].find((x) => x.posicion === nombre)?.drills ?? [];
  if (["CB", "S", "DB"].includes(p)) return { grupo: "DB", drills: g("DB") };
  if (p === "LB") return { grupo: "LB", drills: g("LB") };
  if (["DT", "DE", "DL"].includes(p)) return { grupo: "DL", drills: g("DL") };
  if (p === "QB") return { grupo: "QB", drills: g("QB") };
  if (["RB", "FB"].includes(p)) return { grupo: "RB/FB", drills: g("RB/FB") };
  if (p === "WR") return { grupo: "WR", drills: g("WR/TE") };
  if (p === "TE") return { grupo: "TE", drills: [...g("WR/TE"), ...g("TE")] };
  if (p.startsWith("OL")) return { grupo: "OL", drills: g("OL") };
  return null;
}
