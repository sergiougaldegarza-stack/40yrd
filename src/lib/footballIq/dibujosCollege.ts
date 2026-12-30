/**
 * Dibujos de QB College ("C1/1", "C1/q1", "COL-01"). Contenido: qb_college.json (hilo de contenido).
 * Ofensiva de 11 (índices 0–10) y defensa nickel 4-2-5 (11–21): 11-14 DL, 15-16 LB, 17 N, 18-19 CB, 20-21 S.
 */
import { S, de, of, type Diagrama, type Jugador } from "./formaciones";
import type { Blanco, Dibujo } from "./dibujosInfantil";
import {
  D, con, mas, sobre, mueve, espejo, sinL, rango, LINEA, X, Z, SL, WY, SY, SG, R, pase, defT, balon, carrera, finta, bloq, lanza, lineas, pasos,
  GA, GB, dl, lb, cb, sf, Y12, porJug, porIdx, CB_I, CB_D, S1, S2, ofensivos, defensa, retrocede, cortaCB, huecoC2,
} from "./dibujosJuvenil";

type P = [number, number];
const sg = (x: number) => (x > 0 ? 1 : -1);
const Y15 = -15.5;

// ——— ofensiva ———
/** Trips a la derecha: 5 QB 6 RB 7 X 8 (adentro) 9 (medio) 10 Z. */
const TRIPS = D([...LINEA, of("QB", 0, 6), of("RB", -3.4, 6), of("WR", X, WY), of("WR", 3 * S + 1.5, SY), of("WR", 13, SY), of("WR", Z, WY)]);
const BUNCH = D([...LINEA, of("QB", 0, 6), of("RB", -3.4, 6), of("WR", X, WY), of("WR", 12, WY), of("WR", 10.2, 2.9), of("WR", 13.8, 2.9)]);
/** Empty: 5 QB y cinco receptores (6-10). */
const EMPTY = D([...LINEA, of("QB", 0, 6), of("WR", X, WY), of("WR", -SL, SY), of("WR", 3 * S + 1.5, SY), of("WR", 13, SY), of("WR", Z, WY)]);
/** Wishbone: 5 TE 6 QB 7 FB 8 RB izquierdo 9 RB derecho 10 WR. */
const WISH = D([...LINEA, { t: "TE", x: 3 * S, y: 0.3 }, of("QB", 0, 2.9), of("FB", 0, 5.6), of("RB", -3, 8.2), of("RB", 3, 8.2), of("WR", X, WY)]);
/** Shotgun 2x2 con el RB a la izquierda del QB (zone read). */
const SGI = mueve(SG, 6, -3.4, 6);

// ——— defensa nickel (11–21) ———
type Cob = 0 | 1 | 2 | "2m" | 3 | 4 | 6 | "t2";
/** Los dos DL de adentro: uno pegado al centro y otro frente al guardia (lado over/under). */
const frenteDL = (abre: 1 | -1) => [dl(-2.6 * S), dl(abre > 0 ? -0.35 * S : -1 * S), dl(abre > 0 ? 1 * S : 0.35 * S), dl(2.6 * S)];
function N425(c: Cob, abre: 1 | -1 = 1): Jugador[] {
  const press = c === 0 || c === "2m";
  const cbY = press ? -3.4 : c === 4 ? -7.2 : c === 3 ? -6.5 : c === 2 || c === "t2" ? -4.2 : -4.8;
  const cbs = c === 6 ? [cb(X + 1, -7.2), cb(Z - 1, -4.2)] : [cb(X + 1, cbY), cb(Z - 1, cbY)];
  const ss: Jugador[] = c === 0 ? [sf(4.5, -7), sf(-4.5, -7)] : c === 1 || c === 3 ? [sf(0, -15), sf(6, -8.5)]
    : c === 4 ? [sf(-7, -12.5), sf(7, -12.5)] : c === 6 ? [sf(-7, -12.5), sf(9, -14)] : [sf(-9, -14), sf(9, -14)];
  return [...frenteDL(abre), lb(-2.5, press ? -4.2 : -6.4), lb(3, press ? -4.2 : -6.4), de("N", -SL, press ? -3.6 : -5), ...cbs, ...ss];
}
const vs = (o: Diagrama, c: Cob, x: Partial<Diagrama> = {}, abre: 1 | -1 = 1) => D([...o.jugadores, ...N425(c, abre)], x);
const LB1 = 15, LB2 = 16, NI = 17;
const D335: Jugador[] = [dl(-2 * S), dl(0), dl(2 * S), lb(-5), lb(0, -6.6), lb(5), de("N", -SL, -5), cb(X + 1, -4.8), cb(Z - 1, -4.8), sf(-9, -14), sf(9, -14)];
const D43: Jugador[] = [dl(-2.5 * S), dl(-0.5 * S), dl(0.5 * S), dl(2.5 * S), lb(-7), lb(0, -6.6), lb(7), cb(X + 1, -4.8), cb(Z - 1, -4.8), sf(-9, -14), sf(9, -14)];
const soloDef = (d: Diagrama) => con(d, { apaga: ofensivos });

// ——— rutas College ———
const comeback = (x: number, y: number): P[] => [[x, y], [x, Y15], [x + sg(x) * 1.8, Y15 + 2.2]];
const cruce = (x: number, y: number): P[] => [[x, y], [x, -3], [x - sg(x) * 24, -4]];
const pivot = (x: number, y: number): P[] => [[x, y], [x, -2], [x - sg(x) * 2.6, -4], [x + sg(x) * 3.4, -4.4]];
const glance = (x: number, y: number): P[] => [[x, y], [x, -5], [x - sg(x) * 4.5, -12]];
const ycross: P[] = [[SL, SY], [SL - 1, -5], [-4, -10], [-16, -13]];

// ——— después del snap ———
const corren = (desde: P[], a: P = [0, 4.2]) => desde.map(([x, y]) => defT([[x, y + 0.7], [x + (a[0] - x) * 0.6, a[1] - 0.6]]));
const llegan6 = corren([[-2.6 * S, -2.4], [-0.35 * S, -2.4], [S, -2.4], [2.6 * S, -2.4], [-2.5, -4.2], [3, -4.2]]);
const c4Atras = (d: Diagrama) => mas(d, retrocede(X + 1, -7.2), retrocede(Z - 1, -7.2));
const rotan = (d: Diagrama) => mas(d, defT([[-9, -13.4], [-1, -15.2]]), defT([[9, -13.4], [6, -8.6]]));
const tampa = (d: Diagrama) => mas(d, defT([[-2.5, -7], [-0.6, -13.4]]));
const persigueA = (x: number, y: number, a: P) => defT([[x, y - 0.6], a]);
const zonas4 = [{ x: -21.5, y: -19, w: 10.7, h: 7, color: "#38bdf8" }, { x: -10.7, y: -19, w: 10.6, h: 7, color: "#38bdf8" }, { x: 0.1, y: -19, w: 10.6, h: 7, color: "#38bdf8" }, { x: 10.8, y: -19, w: 10.7, h: 7, color: "#38bdf8" }];
const c4Des = mueve(mueve(vs(SG, 4), CB_I, X + 1, -14), CB_D, Z - 1, -14);
const c6Des = (izqAlFondo = true) => {
  const d = mueve(vs(SG, 6), CB_I, X + 1, -14);
  return izqAlFondo ? d : espejo(d);
};

// ——— jugadas ———
const zoneRead = mas(vs(SGI, 2), ...pasos(false, false), carrera([[-3.4, 6], [-0.5, 4.8], [2.2, 1.8], [3.2, -3]]));
const ULT = 11; // último DL izquierdo (sin bloqueo en zone read a la derecha)
const cierraZR = defT([[-2.6 * S + 0.6, -1.8], [-1.6, 1.4]]);
const wishDef = [dl(-3.4 * S), dl(-1.5 * S), dl(0.5 * S), dl(2 * S), de("DL", 3.4 * S, -2.4), lb(-4), lb(4), de("LB", 3.4 * S + 4, -4.5), cb(X + 1, -4.8), cb(15, -6), sf(0, -15)];
const W_ULT = 15, W_SIG = 18; // último DL derecho y el siguiente defensivo (afuera)
const wish = D([...WISH.jugadores, ...wishDef], { trazos: [bloq([[-2 * S, -0.9], [-3.2 * S, -2]]), bloq([[-S, -0.9], [-1.5 * S, -2]]), bloq([[0, -0.9], [0.4 * S, -2]]), bloq([[S, -0.9], [1.9 * S, -2]]), bloq([[2 * S, -0.9], [4, -4.6]]), bloq([[3 * S, 0.3], [-3.6, -4.6]])] });
const fbDive = carrera([[0, 5.6], [GB, 2], [GB, -4]]);
const qbFuera = carrera([[0, 2.9], [5, 3.6], [3.4 * S + 2, 2.6], [3.4 * S + 3.4, -3]]);
const pitchRB = finta([[3, 8.2], [7, 7], [3.4 * S + 7, 4.6]]);
const rpo = mas(vs(SG, 1), ...pasos(false, false), carrera([[3.4, 6], [1.4, 4], [-GA, -3.4]]), pase(glance(Z, WY)));
const lbRPO = LB2;
const verticales = mas(vs(SG, 3), pase(R.go(X, WY)), pase([[-SL, SY], [-SL + 1, -17]]), pase([[SL, SY], [SL - 1, -17]]), pase(R.go(Z, WY)));
const shallow = (d: Diagrama) => mas(d, pase(cruce(SL, SY)), pase(R.dig(-SL, SY)));
const sh = mueve(mas(vs(SG, 3)), LB2, 0, -6.2);
const mesh = (d: Diagrama) => mas(d, pase(cruce(-SL, SY)), pase([[SL, SY], [SL, -4.6], [-12, -5.4]]));
const screen = mas(vs(SG, 0), ...llegan6, bloq([[-S, 1.1], [4, 2.8], [11, 1.6]]), bloq([[0, 1.1], [5, 3.2], [13, 2.4]]), bloq([[S, 1.1], [6, 3.6], [15, 3]]), pase([[3.4, 6], [9, 5.4], [12, 4.4]]), pase(R.go(X, WY)), pase(R.go(Z, WY)));

export const DIBUJOS_C: Record<string, Dibujo> = {
  // ——— Ritmo y territorio ———
  "C1/1": mas(vs(SG, 2), defT([[-14, -7], [-11, -5.4]]), defT([[4, -10], [3, -7]]), defT([[13, -9], [9.4, -13.4]])),
  "C1/2": con(mas(vs(SG, 2), defT([[-14, -7], [-11, -5.4]]), defT([[4, -10], [3, -7]]), defT([[13, -9], [9.4, -13.4]])), { apaga: [...ofensivos, ...defensa.filter((i) => ![NI, LB2, S2].includes(i))] }),
  "C1/3": { campo: true, sombra: [50, 100], balon: 62, texto: "Atacas →" },
  "C1/4": { campo: true, acerca: true, tramo: [43, 53], recorrido: [43, 52], balon: 52, texto: "Cuarto down" },
  "C1/5": { campo: true, balon: 80, patada: [80, 106], texto: "Atacas →" },
  "C1/q1": mueve(mueve(mueve(mas(vs(SG, 2), defT([[-14, -7], [-11, -5.4]]), defT([[4, -10], [3, -7]]), defT([[13, -9], [9.4, -13.4]])), NI, -14, -7), LB2, 4, -10), S2, 13, -9),
  "C1/q2": { campo: true, balon: 65, texto: "Atacas →" },
  "COL-01": { campo: true, balon: 70, texto: "← Atacas" },
  "COL-02": { campo: true, acerca: true, tramo: [46, 56], recorrido: [46, 55], balon: 55, texto: "Cuarto down" },
  "COL-03": { campo: true, acerca: true, tramo: [82, 92], balon: 83, texto: "Cuarto down" },
  // ——— Formaciones y frentes ———
  "C2/1": TRIPS, "C2/2": con(vs(TRIPS, 2), { marcas: [{ x: 13, y: 4, texto: "3" }, { x: 13, y: -10, texto: "2" }], apaga: [...rango(0, 7), ...defensa.filter((i) => ![CB_D, S2].includes(i))] }),
  "C2/3": con(BUNCH, { foco: ["WR"] }), "C2/4": EMPTY, "C2/5": mas(vs(EMPTY, 0), ...llegan6),
  "C2/q1": sinL(BUNCH), "C2/q2": sinL(mueve(mueve(mueve(vs(TRIPS, 2), NI, -13, -5), LB1, -6, -6.4), LB2, 2, -6.6)),
  "COL-04": sinL(espejo(TRIPS)), "COL-05": sinL(EMPTY), "COL-06": [sinL(TRIPS), sinL(BUNCH), sinL(EMPTY)],
  "C3/1": mas(soloDef(vs(SG, 2)), defT([[-SL - 3, -1], [-SL, -4.4]]), defT([[-6, -6.4], [-9, -9]])),
  "C3/2": [con(soloDef(D([...SG.jugadores, ...N425(2).map((j, i) => (i < 4 ? { ...j, t: String(i + 1) } : i < 6 ? { ...j, t: String(i - 3) } : { ...j, t: String(i - 5) })) ])), { nombre: "4-2-5" }),
    con(soloDef(D([...SG.jugadores, ...D335.map((j, i) => (i < 3 ? { ...j, t: String(i + 1) } : i < 6 ? { ...j, t: String(i - 2) } : { ...j, t: String(i - 5) }))])), { nombre: "3-3-5" })],
  "C3/3": con(vs(SG, 2), { zonas: [{ x: -8.8, y: -8.4, w: 17.6, h: 7 }] }),
  "C3/4": con(vs(mas(SG), 2), { apaga: [...rango(5, 11), ...defensa.filter((i) => i !== 12 && i !== 13)] }),
  "C3/5": [con(vs(D([...LINEA, { t: "TE", x: 3 * S, y: 0.3 }, ...SG.jugadores.slice(5, 10)]), 2, {}, 1), { nombre: "Over", foco: ["TE"] }),
    con(vs(D([...LINEA, { t: "TE", x: 3 * S, y: 0.3 }, ...SG.jugadores.slice(5, 10)]), 2, {}, -1), { nombre: "Under", foco: ["TE"] })],
  "C3/6": con(vs(D([...LINEA, { t: "TE", x: 3 * S, y: 0.3 }, ...SG.jugadores.slice(5, 10)]), 2, {}, 1), { gaps: true, gapsLado: 1, resaltaGaps: ["A+"] }),
  "C3/q1": sinL(vs(SG, 2)),
  "C3/q2": sinL(vs(D([...LINEA, { t: "TE", x: 3 * S, y: 0.3 }, ...SG.jugadores.slice(5, 10)]), 2, {}, 1)),
  "COL-07": sinL(soloDef(D([...SG.jugadores, ...D335]))),
  "COL-08": [con(sinL(D([...SG.jugadores, ...D43])), { nombre: "4-3" }), con(sinL(vs(SG, 2)), { nombre: "4-2-5" })],
  "COL-09": sinL(vs(D([...LINEA, { t: "TE", x: -3 * S, y: 0.3 }, ...SG.jugadores.slice(5, 10)]), 2, {}, 1)),
  // ——— Rutas ———
  "C4/1": con(mas(SG, pase(comeback(Z, WY))), { zonas: [{ x: -21.5, y: Y15 - 0.15, w: 43, h: 0.3, color: "#fff" }], marcas: [{ x: -4.5, y: Y15 - 0.9, texto: "15 yardas" }] }),
  "C4/2": con(mas(SG, pase(cruce(SL, SY))), lineas(5)),
  "C4/3": mas(SG, pase(pivot(SL, SY))),
  "C4/4": mas(SG, pase(comeback(Z, WY)), balon([[0.6, 5.2], [Z + 1.6, Y15 + 2]])),
  "C4/q1": con(mas(SG, pase(comeback(Z, WY)), pase(R.curl(X, WY)), pase(R.dig(SL, SY))), { zonas: [{ x: -21.5, y: Y12 - 0.15, w: 43, h: 0.3, color: "#fff" }, { x: -21.5, y: Y15 - 0.15, w: 43, h: 0.3, color: "#fff" }], marcas: [{ x: -4.5, y: Y12 - 0.9, texto: "12 yardas" }, { x: -4.5, y: Y15 - 0.9, texto: "15 yardas" }] }),
  "C4/q2": mas(SG, pase(pivot(SL, SY))),
  "COL-10": con(mas(SG, pase(comeback(Z, WY))), { zonas: [{ x: -21.5, y: Y15 - 0.15, w: 43, h: 0.3, color: "#fff" }], marcas: [{ x: -4.5, y: Y15 - 0.9, texto: "15 yardas" }] }),
  "COL-11": con(mas(SG, pase(cruce(-SL, SY)), pase(R.dig(SL, SY)), pase(R.go(X, WY)), pase(comeback(Z, WY))), lineas(5, 12)),
  "COL-12": con(mas(SG, pase(comeback(Z, WY))), { marcas: [{ x: Z, y: -6 }, { x: Z, y: -13.6 }, { x: Z + 1.8, y: Y15 + 2.2 }] }),
  // ——— Coberturas ———
  "C5/1": mas(con(vs(SG, 2), { foco: ["QB", "S"] }), finta([[0, 4.8], [-8.4, -13]]), finta([[0, 4.8], [8.4, -13]])),
  "C5/2": mas(con(vs(SG, 2), { apaga: [...ofensivos.filter((i) => i !== 5), ...defensa.filter((i) => i !== S1 && i !== S2)] }), finta([[0, 4.8], [-8.4, -13]]), finta([[0, 4.8], [8.4, -13]])),
  "C5/3": rotan(con(vs(SG, 2), { apaga: [...ofensivos, ...defensa.filter((i) => i !== S1 && i !== S2)] })),
  "C5/4": [con(soloDef(vs(SG, 2)), { nombre: "Antes" }), con(soloDef(mueve(mueve(vs(SG, 2), S1, 0, -15), S2, 6, -8.5)), { nombre: "Después" })],
  "C5/q1": sinL(rotan(soloDef(vs(SG, 2)))),
  "C5/q2": sinL(mas(soloDef(vs(SG, 2)), defT([[-9, -14.6], [-11, -17]]), defT([[9, -14.6], [11, -17]]))),
  "COL-13": sinL(mas(soloDef(vs(SG, 1)), defT([[6, -9.2], [10, -14]]), defT([[0, -15.6], [-8, -14.6]]))),
  "COL-14": sinL(rotan(soloDef(vs(SG, 2)))),
  "COL-15": sinL(mas(rotan(soloDef(vs(SG, 2))), retrocede(X + 1, -4.2), retrocede(Z - 1, -4.2))),
  "C6/1": con(c4Des, { zonas: zonas4 }),
  "C6/2": [con(vs(SG, 2), { nombre: "Cover 2", foco: ["CB"] }), con(vs(SG, 4), { nombre: "Cover 4", foco: ["CB"] })],
  "C6/3": [con(c4Atras(vs(SG, 4)), { nombre: "Se va: Cover 4" }), con(vs(SG, 2), { nombre: "Se queda: Cover 2" })],
  "C6/4": con(c4Des, { zonas: [cortaCB(-1), cortaCB(1)] }),
  "C6/q1": sinL(c4Atras(soloDef(vs(SG, 4)))),
  "C6/q2": sinL(mas(mueve(c4Des, CB_D, Z - 1.4, -15.5), pase(R.go(Z, WY)), pase(R.flat(SL, SY)))),
  "COL-16": [sinL(vs(SG, 2)), sinL(vs(SG, 4))],
  "COL-17": sinL(soloDef(c4Des)),
  "COL-18": sinL(mas(c4Des, pase(R.go(X, WY)), pase([[-SL, SY], [-SL + 1, -17]]), pase([[SL, SY], [SL - 1, -17]]), pase(R.go(Z, WY)), pase([[3.4, 6], [9, 4.4], [16, 2]]))),
  "C7/1": con(vs(SG, 6), { zonas: [{ x: -0.15, y: -19, w: 0.3, h: 21, color: "#fff" }] }),
  "C7/2": con(c6Des(), { zonas: [{ x: -21.5, y: -19, w: 10.7, h: 7, color: "#38bdf8" }, { x: -10.7, y: -19, w: 10.6, h: 7, color: "#38bdf8" }, { x: 0.1, y: -19, w: 21.4, h: 7, color: "#7dd3fc" }] }),
  "C7/3": mas(con(vs(SG, 6), { foco: ["CB"] }), retrocede(X + 1, -7.2)),
  "C7/4": con(c6Des(), { zonas: [cortaCB(-1), huecoC2(1)] }),
  "C7/q1": sinL(mas(soloDef(vs(SG, 6)), retrocede(X + 1, -7.2))),
  "C7/q2": sinL(soloDef(c6Des())),
  "COL-19": sinL(espejo(mas(soloDef(vs(SG, 6)), retrocede(X + 1, -7.2)))),
  "COL-20": sinL(mas(c6Des(false), pase(R.flat(SL, SY)), pase(R.flat(-SL, SY)))),
  "COL-21": con(sinL(c6Des(false)), { marcas: [{ x: -18.5, y: -4.2 }, { x: -18.5, y: -10.5 }] }),
  "C8/1": soloDef(vs(SG, 2)), "C8/2": tampa(con(vs(SG, "t2"), { foco: ["LB"] })),
  "C8/3": con(tampa(vs(SG, "t2")), { zonas: [{ x: -5, y: -8.4, w: 10, h: 5, color: "#38bdf8" }] }),
  "C8/4": mas(vs(SG, "2m"), persigueA(X + 1, -3.4, [X + 1.2, -9]), persigueA(Z - 1, -3.4, [Z - 1.2, -9]), persigueA(-SL, -3.6, [-SL + 0.4, -9]), persigueA(-2.5, -4.2, [-6, -8]), persigueA(3, -4.2, [8, -6])),
  "C8/5": mas(vs(SG, "2m"), persigueA(X + 1, -3.4, [X + 1.2, -9]), persigueA(Z - 1, -3.4, [Z - 1.2, -9]), persigueA(-SL, -3.6, [-SL + 0.4, -9]), persigueA(-2.5, -4.2, [-6, -8]), persigueA(3, -4.2, [8, -6]), carrera([[0, 6], [0, -6]])),
  "C8/q1": sinL(tampa(soloDef(vs(SG, "t2")))),
  "C8/q2": sinL(mas(vs(SG, "2m"), pase(R.go(X, WY)), pase(R.go(Z, WY)), pase(R.go(-SL, SY)), pase([[3.4, 6], [10, 4], [16, 2]]), persigueA(X + 1, -3.4, [X + 1.2, -9]), persigueA(Z - 1, -3.4, [Z - 1.2, -9]), persigueA(-SL, -3.6, [-SL + 0.4, -9]), persigueA(-2.5, -4.2, [-8, -6]), persigueA(3, -4.2, [12, -3]))),
  "COL-22": con(sinL(tampa(soloDef(vs(SG, "t2")))), { marcas: [{ x: 0, y: -6.6 }, { x: 0, y: -16.5 }] }),
  "COL-23": sinL(mas(vs(SG, "2m"), persigueA(X + 1, -3.4, [X + 1.2, -9]), persigueA(Z - 1, -3.4, [Z - 1.2, -9]), persigueA(-SL, -3.6, [-SL + 0.4, -9]), persigueA(-2.5, -4.2, [-6, -8]), persigueA(3, -4.2, [8, -6]))),
  "COL-24": [sinL(soloDef(vs(SG, "t2"))), sinL(tampa(soloDef(vs(SG, "t2"))))],
  "C9/1": mas(con(vs(SG, 2), { foco: ["S"] }), defT([[9, -13.4], [1, -8.4]])),
  "C9/2": mas(con(mueve(vs(SG, 1), S2, 0, -8), { apaga: defensa.filter((i) => i !== S2) }), finta([[0, -7.4], [0, 4.6]])),
  "C9/3": mas(mueve(vs(SG, 1), S2, 0, -8), persigueA(X + 1, -4.8, [X + 1.2, -9]), persigueA(Z - 1, -4.8, [Z - 1.2, -9]), persigueA(-SL, -5, [-SL + 0.4, -9]), persigueA(3, -6.4, [7, -3])),
  "C9/4": con(mas(mueve(vs(SG, 1), S2, 0, -8), pase([[SL, SY], [SL, -4], [SL + 4.5, -4]])), { zonas: [{ x: -3, y: -10, w: 6, h: 4, color: "#fb7185" }, { x: 12, y: -6, w: 6, h: 4, color: "#38bdf8" }] }),
  "C9/q1": sinL(mas(mueve(vs(SG, 1), S2, 0, -8), pase(R.cruza(X, WY)), pase(R.cruza(Z, WY)), persigueA(X + 1, -4.8, [-1, -7]), persigueA(Z - 1, -4.8, [1, -7]))),
  "C9/q2": sinL(mas(mueve(vs(SG, 1), S2, 0, -8), pase([[SL, SY], [SL, -2.4], [3, -3.6]]), pase([[-SL, SY], [-SL, -4], [-SL - 4.5, -4]]))),
  "COL-25": sinL(mas(soloDef(vs(SG, 2)), defT([[9, -13.4], [1, -8.4]]), persigueA(X + 1, -4.2, [X + 1.2, -9]), persigueA(Z - 1, -4.2, [Z - 1.2, -9]))),
  "COL-26": sinL(mas(mueve(soloDef(vs(SG, 1)), S2, 0, -8), persigueA(X + 1, -4.8, [X + 1.2, -9]), persigueA(Z - 1, -4.8, [Z - 1.2, -9]), persigueA(-SL, -5, [-SL + 0.4, -9]), persigueA(3, -6.4, [7, -3]))),
  "COL-27": sinL(mas(mueve(mueve(vs(SG, 1), S2, 1.5, -8), LB1, -3, -7.4), pase(R.cruza(-SL, SY)), persigueA(-3, -7.4, [4, -6.4]))),
  "C10/1": soloDef(vs(SG, 0)),
  "C10/2": mas(vs(SG, 0), ...llegan6),
  "C10/3": con(mas(vs(SG, 0), ...llegan6), { marcas: [{ x: -11, y: 3, texto: "5" }, { x: -12.4, y: -6.6, texto: "6" }], apaga: rango(5, 11) }),
  "C10/4": mas(vs(SG, 0), pase(R.slant(Z, WY)), lanza([0, 6], R.slant(Z, WY))),
  "C10/q1": sinL(soloDef(vs(SG, 0))),
  "C10/q2": sinL(mas(vs(SG, 0), ...llegan6, pase(R.slant(Z, WY)), pase(R.go(X, WY)))),
  "COL-28": sinL(mas(vs(EMPTY, 0), ...llegan6)),
  "COL-29": [sinL(soloDef(vs(SG, 1))), sinL(soloDef(vs(SG, 0)))],
  "COL-30": sinL(mas(vs(SG, 2), ...corren([[-2.6 * S, -2.4], [-0.35 * S, -2.4], [S, -2.4], [2.6 * S, -2.4]]), defT([[-2.5, -7], [-3, -9]]), defT([[3, -7], [3.4, -9]]))),
  // ——— Playbook ———
  "C11/1": zoneRead, "C11/2": con(mueve(zoneRead, ULT, -2.6 * S, -2.4, { lee: true }), { apaga: defensa.filter((i) => i !== ULT) }),
  "C11/3": mas(zoneRead, cierraZR, carrera([[0, 6], [-4, 4.8], [-2.6 * S - 1, 1], [-2.6 * S - 1.4, -4]])),
  "C11/4": zoneRead, "C11/5": mas(zoneRead, finta([[-2.6 * S + 0.6, -1.8], [-1.6, 1.4]]), finta([[-2.6 * S - 0.4, -1.8], [-2.6 * S - 1.6, 1.2]])),
  "C11/q1": sinL(mas(con(zoneRead, { trazos: zoneRead.trazos!.slice(0, 5) }), cierraZR)),
  "C11/q2": sinL(espejo(con(zoneRead, { trazos: zoneRead.trazos!.slice(0, 5) }))),
  "COL-31": sinL(espejo(con(zoneRead, { trazos: zoneRead.trazos!.slice(0, 5) }))),
  "COL-32": sinL(espejo(mas(con(zoneRead, { trazos: zoneRead.trazos!.slice(0, 5) }), cierraZR))),
  "COL-33": sinL(con(zoneRead, { trazos: zoneRead.trazos!.slice(0, 5) })),
  "C12/1": con(WISH, { foco: ["FB", "RB"] }), "C12/2": mas(wish, fbDive),
  "C12/3": mas(wish, defT([[3.4 * S - 0.6, -2], [GB + 1, 0.4]]), qbFuera, pitchRB),
  "C12/4": mas(wish, defT([[3.4 * S - 0.6, -2], [GB + 1, 0.4]]), qbFuera, defT([[3.4 * S + 4, -5], [3.4 * S + 3, 1.6]]), balon([[3.4 * S + 2.6, 2.6], [3.4 * S + 6.4, 4.6]])),
  "C12/5": mas(wish, defT([[3.4 * S - 0.6, -2], [GB + 1, 0.4]]), qbFuera, defT([[3.4 * S + 4, -5], [3.4 * S + 7, 2.6]])),
  "C12/q1": sinL(mueve(mueve(mas(wish, defT([[3.4 * S - 0.6, -2], [GB + 1, 0.4]]), defT([[3.4 * S + 4, -5], [3.4 * S + 1.4, 1]])), 6, 3.4 * S + 1, 2.6), 9, 3.4 * S + 5, 4.6)),
  "C12/q2": sinL(wish),
  "COL-34": sinL(espejo(mas(wish, defT([[3.4 * S - 0.6, -2], [GB + 1, 0.4]])))),
  "COL-35": sinL(espejo(mueve(mueve(mas(wish, defT([[3.4 * S - 0.6, -2], [GB + 1, 0.4]]), defT([[3.4 * S + 4, -5], [3.4 * S + 6, 3.4]])), 6, 3.4 * S + 1, 2.6), 9, 3.4 * S + 5, 4.6))),
  "C13/1": rpo, "C13/2": con(rpo, { foco: ["LB"] }),
  "C13/3": mas(rpo, defT([[3, -7], [1.2, -3]]), lanza([0, 6], glance(Z, WY))),
  "C13/4": mas(mueve(rpo, lbRPO, 12, -8), balon([[0.6, 5.6], [2.8, 5.6]])),
  "C13/5": con(rpo, { apaga: rango(5, 22) }),
  "C13/q1": sinL(mas(rpo, defT([[3, -7], [1.2, -3]]))),
  "C13/q2": sinL(espejo(mueve(rpo, lbRPO, 12, -8))),
  "COL-36": sinL(espejo(mas(rpo, defT([[3, -7], [1.2, -3]])))),
  "COL-37": sinL(con(rpo, { trazos: [] })),
  "C14/1": mas(SG, pase(R.go(X, WY)), pase([[-SL, SY], [-SL + 1, -17]]), pase([[SL, SY], [SL - 1, -17]]), pase(R.go(Z, WY))),
  "C14/2": con(mueve(mueve(verticales, CB_I, X + 1, -15), CB_D, Z - 1, -15), { marcas: [{ x: -4.5, y: 3.4, texto: "4" }, { x: -4.5, y: -18.5, texto: "3" }] }),
  "C14/3": con(mueve(mueve(verticales, CB_I, X + 1, -15), CB_D, Z - 1, -15), { foco: ["S"] }),
  "C14/4": mas(mueve(mueve(verticales, CB_I, X + 1, -15), CB_D, Z - 1, -15), defT([[0, -15.6], [-6.5, -16.6]]), lanza([0, 6], [[SL - 1, -17]])),
  "C14/5": mas(c4Des, pase(R.go(X, WY)), pase([[-SL, SY], [-SL + 1, -17]]), pase([[SL, SY], [SL - 1, -17]]), pase(R.go(Z, WY)), pase([[3.4, 6], [9, 4.4], [16, 2]])),
  "C14/q1": sinL(mas(mueve(mueve(verticales, CB_I, X + 1, -15), CB_D, Z - 1, -15), defT([[0, -15.6], [-6.5, -16.6]]))),
  "COL-38": sinL(mas(mueve(mueve(verticales, CB_I, X + 1, -15), CB_D, Z - 1, -15), defT([[0, -15.6], [6.5, -16.6]]))),
  "COL-39": sinL(soloDef(mueve(mueve(verticales, CB_I, X + 1, -15), CB_D, Z - 1, -15))),
  "C15/1": con(shallow(SG), lineas(5, 12)), "C15/2": con(shallow(sh), { foco: ["LB"] }),
  "C15/3": mas(shallow(sh), defT([[0, -6.8], [1, -3.6]]), lanza([0, 6], R.dig(-SL, SY))),
  "C15/4": mas(shallow(sh), defT([[0, -6.8], [-1, -11]]), lanza([0, 6], [[-12, -3.4]])),
  "C15/q1": sinL(mas(shallow(sh), defT([[0, -6.8], [1, -3.6]]))),
  "C15/q2": sinL(espejo(mas(shallow(sh), defT([[0, -6.8], [-1, -11]])))),
  "COL-40": sinL(mas(shallow(sh), defT([[0, -6.8], [-1, -11]]))),
  "COL-41": sinL(espejo(mas(shallow(sh), defT([[0, -6.8], [1, -3.6]])))),
  "C16/1": mesh(SG),
  "C16/2": mas(mesh(vs(SG, 0)), persigueA(-SL, -3.6, [-2, -3]), persigueA(3, -4.2, [-0.4, -3.2])),
  "C16/3": con(mas(SG, pase([[-SL, SY], [-SL, -2.4], [-1.5, -3.4]]), pase([[SL, SY], [SL, -3.4], [3.5, -4.4]])), { zonas: [{ x: -4, y: -6, w: 3.4, h: 4, color: "#38bdf8" }, { x: 2, y: -7, w: 3.4, h: 4, color: "#38bdf8" }] }),
  "C16/4": [con(mas(mesh(SG), lanza([0, 6], [[12, -3.4]])), { nombre: "Contra individual" }), con(mas(SG, pase([[-SL, SY], [-SL, -2.4], [-1.5, -3.4]]), lanza([0, 6], [[-1.5, -3.4]])), { nombre: "Contra zona" })],
  "C16/q1": sinL(mas(mesh(vs(SG, 0)), persigueA(-SL, -3.6, [-2, -3]), persigueA(3, -4.2, [-0.4, -3.2]))),
  "C16/q2": sinL(mesh(vs(SG, 3))),
  "COL-42": sinL(mesh(SG)),
  "COL-43": sinL(mas(vs(SG, 3), pase([[-SL, SY], [-SL, -2.4], [-1.5, -3.4]]), pase([[SL, SY], [SL, -3.4], [-6, -4.4]]))),
  "C17/1": mas(vs(SG, 3), pase(ycross)),
  "C17/2": mas(vs(SG, 3), pase(ycross), pase(R.go(X, WY)), retrocede(X + 1)),
  "C17/3": mas(mueve(mueve(vs(SG, 3), LB1, -3, -8.6), LB2, 3, -7.8), pase([[SL, SY], [SL - 1, -5], [4.4, -8.6]])),
  "C17/4": mas(mueve(mueve(vs(SG, 3), LB1, -3, -8.6), LB2, 3, -7.8), pase(ycross), lanza([0, 6], [[-12, -12]])),
  "C17/q1": con(sinL(mueve(mueve(mas(vs(SG, 3), pase(ycross)), LB1, -2, -8.4), LB2, 5, -6.4)), { marcas: [{ x: 3.2, y: -7.6 }, { x: -3.6, y: -10.2 }, { x: -12, y: -12 }] }),
  "COL-44": sinL(mueve(mueve(mas(vs(SG, 3), pase([[SL, SY], [SL - 1, -5], [4.4, -8.6]])), LB1, 3.2, -9), LB2, -6, -7)),
  "C18/1": mas(vs(SG, 0), ...llegan6), "C18/2": mas(vs(SG, 0), ...corren([[-2.6 * S, -2.4], [-0.35 * S, -2.4], [S, -2.4], [2.6 * S, -2.4]], [0, 3.6])),
  "C18/3": mas(SG, bloq([[-S, 1.1], [4, 2.8], [11, 1.6]]), bloq([[0, 1.1], [5, 3.2], [13, 2.4]]), bloq([[S, 1.1], [6, 3.6], [15, 3]]), pase([[3.4, 6], [9, 5.4], [12, 4.4]])),
  "C18/4": mas(screen, balon([[0.4, 5], [12, 4.4]])),
  "C18/q1": sinL(screen),
  "COL-45": sinL(espejo(con(screen, { trazos: screen.trazos!.slice(0, 10) }))),
};

const esReceptor = (j: { i: number; de: boolean }) => !j.de && j.i >= 7;
export const TOQUES_C: Record<string, (b: Blanco) => string | null> = {
  "C2/q2": (b) => (b.tipo === "jugador" && !b.de && b.i >= 7 ? (b.i === 7 ? "Izquierdo" : "Derecho") : null),
  "C4/q1": porIdx("trazo", ["La que regresa hacia la orilla", "La que voltea hacia el centro", "La que corta al centro"]),
  "C6/q2": porIdx("trazo", ["La profunda", "La corta"]),
  "C7/q2": porJug({ [CB_D]: "El que se quedó corto", [CB_I]: "El que se fue al fondo" }),
  "C9/q1": porJug({ [S2]: "El que bajó al centro", [S1]: "El que se quedó al fondo" }, (j) => (j.de && [CB_I, CB_D, NI, LB1, LB2].includes(j.i) ? "Uno que sigue a un receptor" : null)),
  "C9/q2": porIdx("trazo", ["La que va al centro", "La que va a la orilla"]),
  "C10/q2": porIdx("trazo", [null, null, null, null, null, null, "Slant", "Go"]),
  "C11/q1": porJug({ 5: "Quarterback", 6: "Corredor" }), "C11/q2": porJug({ 5: "Quarterback", 6: "Corredor" }),
  "C12/q1": porJug({ 6: "Quarterback", 9: "Corredor de afuera", 7: "Fullback" }), "C12/q2": porJug({ 6: "Quarterback", 9: "Corredor de afuera", 7: "Fullback" }),
  "C14/q1": porJug({ 9: "Receptor de adentro, derecha", 8: "Receptor de adentro, izquierda", 7: "Receptores de afuera", 10: "Receptores de afuera" }),
  "C15/q1": porIdx("trazo", ["Cruce corto", "Dig"]), "C15/q2": porIdx("trazo", ["Cruce corto", "Dig"]),
  "C17/q1": porIdx("marca", ["Detrás del primer apoyador", "Detrás del segundo apoyador", "Después de los dos apoyadores"]),
  "C18/q1": (b) => porJug({ 6: "Corredor" }, (j) => (esReceptor(j) ? "Receptor" : null))(b) ?? porIdx("trazo", [...Array(9).fill(null), "Corredor", "Receptor", "Receptor"])(b),
  "COL-06": porIdx("dibujo", ["Tres receptores separados de un lado", "Tres receptores muy juntos", "Nadie atrás con el quarterback"]),
  "COL-08": porIdx("dibujo", ["La que tiene cuatro atrás", "La que tiene cinco atrás"]),
  "COL-11": porIdx("trazo", ["El que cruza a menos de 5 yardas", "El que corta a 12 yardas", "El recto", "El que regresa a la orilla"]),
  "COL-12": porIdx("marca", ["A 5 yardas", "Justo antes del quiebre", "Ya volteado"]),
  "COL-14": porJug({ [S1]: "El que corrió al centro", [S2]: "El que bajó" }),
  "COL-16": porIdx("dibujo", ["Esquineros cerca", "Esquineros separados"]),
  "COL-18": porJug({ 6: "Corredor" }, (j) => (esReceptor(j) ? "Uno de los que van al fondo" : null)),
  "COL-20": porIdx("trazo", ["Derecha", "Izquierda"]),
  "COL-21": porIdx("marca", ["Donde está el esquinero", "Detrás del esquinero"]),
  "COL-22": porIdx("marca", ["Centro corto", "Centro profundo"]),
  "COL-24": porIdx("dibujo", ["Apoyador en lo corto", "Apoyador al fondo"]),
  "COL-27": porJug({ [S2]: "El que te mira", [LB1]: "El que sigue a un receptor" }),
  "COL-29": porIdx("dibujo", ["Un safety al fondo", "Nadie al fondo"]),
  "COL-31": porJug({ [ULT]: "Último de la línea, a la derecha" }, (j) => (j.de ? "Otro defensivo" : null)),
  "COL-32": porJug({ 5: "Quarterback", 6: "Corredor" }), "COL-33": porJug({ 5: "Quarterback", 6: "Corredor" }),
  "COL-35": porJug({ 6: "Quarterback", 9: "Corredor de afuera" }),
  "COL-37": porJug({ [lbRPO]: "Apoyador de ese lado", [S1]: "Safety del otro lado", 12: "Defensivo frente al centro" }),
  "COL-38": porJug({ 9: "Receptor de adentro, derecha", 8: "Receptor de adentro, izquierda", 7: "Receptores de afuera", 10: "Receptores de afuera" }),
  "COL-40": porIdx("trazo", ["Cruce corto", "Dig"]), "COL-41": porIdx("trazo", ["Cruce corto", "Dig"]),
  "COL-43": porIdx("trazo", ["El que se detuvo", "El que sigue corriendo"]),
};
void W_ULT; void W_SIG; void sobre;
