/** Reglas de Football IQ decididas por Checo (2026-12-29 y 2026-12-30). */
export const NIVELES = [
  { nombre: "Infantil", rango: "0–20", puntos: 20, segundos: 20, color: "#00ffc8", escudo: "/football-iq/football_iq_1_infantil_chico.svg" },
  { nombre: "Juvenil", rango: "21–50", puntos: 30, segundos: 15, color: "#14b4ff", escudo: "/football-iq/football_iq_2_juvenil_chico.svg" },
  { nombre: "College", rango: "51–85", puntos: 35, segundos: 10, color: "#ff2f6d", escudo: "/football-iq/football_iq_3_college_chico.svg" },
  { nombre: "PRO", rango: "86–100", puntos: 15, segundos: 8, color: "#ffc81a", escudo: "/football-iq/football_iq_4_pro_chico.svg" },
] as const;
export type NombreNivel = (typeof NIVELES)[number]["nombre"];

export const POSICIONES = [
  { codigo: "QB", nombre: "Quarterback" }, { codigo: "RB", nombre: "Running back y fullback" }, { codigo: "WR", nombre: "Wide receiver" },
  { codigo: "TE", nombre: "Tight end" }, { codigo: "OL", nombre: "Línea ofensiva" }, { codigo: "DL", nombre: "Línea defensiva" },
  { codigo: "LB", nombre: "Linebacker" }, { codigo: "CB", nombre: "Cornerback" }, { codigo: "S", nombre: "Safety" },
] as const;

