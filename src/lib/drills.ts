/** Position Drills: 8ª prueba del Combine 40 YRD (Checo 2026-12-10). La califica un coach;
 *  por ahora NO entra en la puntuación ni en los rankings (rúbrica en definición). */
export type GrupoDrills = { posicion: string; drills: string[] };

export const DRILLS_DEFENSIVOS: GrupoDrills[] = [
  { posicion: "DB", drills: ["Receiving Line Drill", "Back Pedal, Turn and Catch", "“W” Drill", "Back Pedal, Weave, 90 Degree and Catch", "Back Pedal and Transition 45 Degree Reaction", "Close and Speed Turn Drill", "Back Pedal, Break Forward, Speed Turn and Catch"] },
  { posicion: "LB", drills: ["4-Bag Agility Drill", "Wave Drill", "90 Degree Catch Drill", "Pass Rush L & R", "Back Pedal", "Back Pedal and React"] },
  { posicion: "DL", drills: ["Punch, Hand, Shiver Drill", "Body Control Drill", "4-Bag COD Drill", "Pass Rush L & R", "Front Wave Drill and Lateral Reaction"] },
];

export const DRILLS_OFENSIVOS: GrupoDrills[] = [
  { posicion: "QB", drills: ["Pocket Movement", "3-5-5-7 Step Drops/Throws", "7 Step Roll Out, Right and Left", "Throw Routes to Receivers"] },
  { posicion: "RB/FB", drills: ["Off-tackle Reaction", "Change of Direction (COD) Pitch Drill", "Blast Read", "Find the Ball Drill", "Pass Routes"] },
  { posicion: "WR/TE", drills: ["Sideline Tap-Tap Drill", "Over Shoulder Catch Drill", "Multiple Catch/Gauntlet Drill", "Pass Routes"] },
  { posicion: "TE", drills: ["Block Explosion"] },
  { posicion: "OL", drills: ["COD Wave Drill", "Long Pull", "Short Pull Power", "Pass Pro Mirror", "Pass Pro Rush L & R", "Drop and Flip Drill"] },
];
