/**
 * Dibujos de QB Juvenil: uno por pantalla ("J1/1"), por pregunta de lección ("J1/q1") y por pregunta
 * del banco ("JUV-01"). El contenido es de qb_juvenil.json (hilo de contenido); aquí se dibuja.
 * Toda la ofensiva tiene 11 jugadores con el mismo orden, así que la defensa empieza en el índice 11.
 */
import { S, de, of, type Diagrama, type Jugador, type Trazo } from "./formaciones";
import type { Blanco, Dibujo } from "./dibujosInfantil";

type P = [number, number];
const D = (j: Jugador[], x: Partial<Diagrama> = {}): Diagrama => ({ nombre: "", nivel: "Juvenil", nota: "", jugadores: j, ...x });
const con = (d: Diagrama, x: Partial<Diagrama>): Diagrama => ({ ...d, ...x });
const mas = (d: Diagrama, ...t: Trazo[]): Diagrama => ({ ...d, trazos: [...(d.trazos ?? []), ...t] });
const sobre = (d: Diagrama, ...j: Jugador[]) => con(d, { jugadores: [...d.jugadores, ...j] });
const mueve = (d: Diagrama, i: number, x: number, y: number, extra: Partial<Jugador> = {}) => con(d, { jugadores: d.jugadores.map((j, k) => (k === i ? { ...j, x, y, ...extra } : j)) });
const espejo = (d: Diagrama): Diagrama => ({
  ...d, jugadores: d.jugadores.map((j) => ({ ...j, x: -j.x })),
  trazos: d.trazos?.map((t) => ({ ...t, p: t.p.map(([x, y]) => [-x, y] as P) })),
  marcas: d.marcas?.map((m) => ({ ...m, x: -m.x })), zonas: d.zonas?.map((z) => ({ ...z, x: -z.x - z.w })),
});
const sinL = (d: Diagrama) => con(d, { sinLetras: true });
const rango = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);

// ——— ofensiva (índices 0–4 línea; luego QB y los demás) ———
const LINEA: Jugador[] = [
  { t: "T", x: -2 * S, y: 0, tipo: "ol" }, { t: "G", x: -S, y: 0, tipo: "ol" }, { t: "C", x: 0, y: 0, tipo: "ol", balon: true },
  { t: "G", x: S, y: 0, tipo: "ol" }, { t: "T", x: 2 * S, y: 0, tipo: "ol" },
];
const X = -17, Z = 17, SL = 10, WY = 0.3, SY = 1.4;
const TE: Jugador = { t: "TE", x: 3 * S, y: 0.3 };
/** Pro Set: 5 TE 6 QB 7 FB 8 RB 9 X 10 Z. */
const PRO = D([...LINEA, TE, of("QB", 0, 2.9), of("FB", -2.4, 6), of("RB", 2.4, 6), of("WR", X, WY), of("WR", Z, SY)]);
/** Single-back: 5 TE 6 QB 7 RB 8 X 9 H 10 Z (dos receptores a la izquierda). */
const SB = D([...LINEA, TE, of("QB", 0, 2.9), of("RB", 0, 7), of("WR", X, WY), of("WR", -SL, SY), of("WR", Z, SY)]);
/** Shotgun 2x2: 5 QB 6 RB 7 X 8 H 9 Y 10 Z. */
const SG = D([...LINEA, of("QB", 0, 6), of("RB", 3.4, 6), of("WR", X, WY), of("WR", -SL, SY), of("WR", SL, SY), of("WR", Z, WY)]);
const ofensivos = rango(0, 11);

// ——— defensa 4-3 (índices 11–21): 11-14 DL, 15-17 LB, 18-19 CB, 20 safety profundo, 21 el otro ———
const dl = (x: number) => de("DL", x, -2.4);
const lb = (x: number, y = -6.2) => de("LB", x, y);
const cb = (x: number, y: number) => de("CB", x, y);
const sf = (x: number, y: number) => de("S", x, y);
type Cob = 1 | 2 | 3;
const D43 = (c: Cob): Jugador[] => [dl(-2.5 * S), dl(-0.5 * S), dl(0.5 * S), dl(2.5 * S), lb(-7), lb(0, -6.6), lb(7),
  cb(X + 1, c === 2 ? -4.2 : c === 3 ? -6.5 : -4.8), cb(Z - 1, c === 2 ? -4.2 : c === 3 ? -6.5 : -4.8),
  ...(c === 2 ? [sf(-9, -14), sf(9, -14)] : [sf(0, -15), sf(5.5, -8.5)])];
const D34: Jugador[] = [dl(-2 * S), dl(0), dl(2 * S), lb(-3.4 * S, -4.2), lb(-2.6), lb(2.6), lb(3.4 * S, -4.2), cb(X + 1, -4.8), cb(Z - 1, -4.8), sf(-9, -14), sf(9, -14)];
const CB_I = 18, CB_D = 19, S1 = 20, S2 = 21, LB_I = 15, LB_D = 17;
const vs = (o: Diagrama, c: Cob, x: Partial<Diagrama> = {}) => D([...o.jugadores, ...D43(c)], x);
const defensa = rango(11, 22);

// ——— líneas de yardas (con letrero) ———
const Y5 = -6, Y12 = -12.5;
const lineas = (...ys: (5 | 12)[]): Partial<Diagrama> => ({
  zonas: ys.map((n) => ({ x: -21.5, y: (n === 5 ? Y5 : Y12) - 0.15, w: 43, h: 0.3, color: "#fff" })),
  marcas: ys.map((n) => ({ x: -4.5, y: (n === 5 ? Y5 : Y12) - 0.9, texto: `${n} yardas` })),
});

// ——— rutas ———
const sg = (x: number) => (x > 0 ? 1 : -1);
const R = {
  go: (x: number, y: number): P[] => [[x, y], [x, -17]],
  hitch: (x: number, y: number): P[] => [[x, y], [x, Y5], [x - sg(x) * 0.9, Y5 + 0.8]],
  curl: (x: number, y: number): P[] => [[x, y], [x, Y12], [x - sg(x) * 1.1, Y12 + 1]],
  dig: (x: number, y: number): P[] => [[x, y], [x, Y12], [x - sg(x) * 9, Y12]],
  post: (x: number, y: number): P[] => [[x, y], [x, -11], [x - sg(x) * 6.5, -17.5]],
  corner: (x: number, y: number): P[] => [[x, y], [x, -10], [x + sg(x) * 5.5, -15.5]],
  slant: (x: number, y: number): P[] => [[x, y], [x, -2.6], [x - sg(x) * 6.5, -8.5]],
  flat: (x: number, y: number): P[] => [[x, y], [x, -0.9], [x + sg(x) * 5.5, -2]],
  cruza: (x: number, y: number): P[] => [[x, y], [x, -4], [x - sg(x) * 18, -6.5]],
};
const pase = (p: P[], etiqueta?: string): Trazo => ({ tipo: "pase", p, etiqueta });
const defT = (p: P[]): Trazo => ({ tipo: "defensa", p });
const balon = (p: P[]): Trazo => ({ tipo: "balon", p });
const carrera = (p: P[]): Trazo => ({ tipo: "carrera", p });
const finta = (p: P[]): Trazo => ({ tipo: "opcion", p });
const bloq = (p: P[]): Trazo => ({ tipo: "bloqueo", p });
const fin = (p: P[]) => p[p.length - 1];
const lanza = (desde: P, ruta: P[]) => balon([[desde[0] + 0.6, desde[1] - 0.8], fin(ruta)]);
const rbFlat: P[] = [[3.4, 6], [8, 4.4], [15, 1.4]];

// ——— carreras ———
const OL_X = [-2 * S, -S, 0, S, 2 * S];
const pasos = (largo: boolean, conTE = true) => [...OL_X, ...(conTE ? [3 * S] : [])].map((x) => bloq([[x + 0.5, -0.8], [x + (largo ? 4 : 1.9), -2]]));
const frente = (excepto: number[] = []) => OL_X.map((x, i) => (excepto.includes(i) ? null : bloq([[x, -0.9], [x, -2.1]]))).filter(Boolean) as Trazo[];
const atras = OL_X.map((x) => pase([[x, 1.1], [x * 0.9, 2.6]]));
const GA = 0.5 * S, GB = 1.5 * S, GD = 3.6 * S;
const RB1: P = [0, 7];
const izA = carrera([RB1, [1.4, 4.4], [GA, -4]]);
const ozD = carrera([RB1, [4, 6.2], [GD + 1.5, 2.4], [GD + 2.2, -4]]);
const pullG = bloq([[-S, 1.1], [-S + 0.6, 2.2], [GB - 0.6, 2.2], [GB, -1.2]]);
const pullT = bloq([[-2 * S, 1.1], [-2 * S + 0.4, 4.6], [GB + 1.4, 4.6], [GB + 2, -0.8]]);
const powerRB = carrera([RB1, [GB - 1, 3.6], [GB, -4]]);
const counterRB = carrera([RB1, [-2.4, 7.6], [-1.4, 6.6], [GB - 0.8, 3.8], [GB, -4]]);
const zone = (largo: boolean) => mas(SB, ...pasos(largo), largo ? ozD : izA);
const power = mas(SB, ...frente([1]), pullG, powerRB);
const counter = mas(SB, ...frente([0, 1]), pullG, pullT, counterRB);

// ——— coberturas (después del snap) ———
const persigue = (x: number, y: number, a: P): Trazo => defT([[x, y - 0.6], a]);
const retrocede = (x: number, y = -6.5) => defT([[x, y - 0.8], [x, -14.5]]);
const zonasC3 = [{ x: -21.5, y: -19, w: 14.3, h: 7, color: "#38bdf8" }, { x: -7.2, y: -19, w: 14.4, h: 7, color: "#38bdf8" }, { x: 7.2, y: -19, w: 14.3, h: 7, color: "#38bdf8" }];
const zonasC2 = [{ x: -21.5, y: -19, w: 21.4, h: 7, color: "#38bdf8" }, { x: 0.1, y: -19, w: 21.4, h: 7, color: "#38bdf8" }];
const cortaCB = (l: 1 | -1) => ({ x: l > 0 ? 13 : -21.5, y: -7.5, w: 8.5, h: 6 });
const huecoC2 = (l: 1 | -1) => ({ x: l > 0 ? 13 : -21.5, y: -12.5, w: 8.5, h: 4.5 });
const c1 = vs(SG, 1), c2 = vs(SG, 2), c3 = vs(SG, 3);
const soloFondo = (d: Diagrama, prof: number[]) => con(d, { apaga: [...ofensivos, ...defensa.filter((i) => !prof.includes(i))] });
/** Cover 1 después del snap: cada uno persigue a su receptor, que cruza. */
const c1Cruce = mas(c1, pase([[X, WY], [X, -3.4], [X + 26, -4.6]]), pase([[Z, WY], [Z, -9], [Z - 26, -10.4]]), persigue(X + 1, -4.8, [X + 23, -5.6]), persigue(Z - 1, -4.8, [Z - 22, -9.4]));
const c3Atras = mas(c3, pase([[X, WY], [X, -4], [X + 9, -7]]), pase([[Z, WY], [Z, -4], [Z - 9, -7]]), retrocede(X + 1), retrocede(Z - 1));
const c2Corto = mas(c2, pase(R.go(X, WY)), pase(R.go(Z, WY)), defT([[-9, -14.6], [-12.5, -16]]), defT([[9, -14.6], [12.5, -16]]));
const c1Des = mueve(mueve(mas(c1, pase(R.go(X, WY)), pase(R.go(Z, WY)), persigue(X + 1, -4.8, [X + 1.4, -12]), persigue(Z - 1, -4.8, [Z - 1.4, -12])), CB_I, X + 1.4, -12), CB_D, Z - 1.4, -12);
const c2Des = mueve(mueve(c2, S1, -12.5, -16), S2, 12.5, -16);
const c3Des = mueve(mueve(c3, CB_I, X + 1, -15), CB_D, Z - 1, -15);

// ——— el defensor que decide ———
const outZ: P[] = [[Z, WY], [Z, Y5], [Z + 3, Y5]];
const slantY: P[] = R.slant(SL, SY);
const decide = D([...SG.jugadores, lb(13.5, -5.4)]); // índice 11: el que decide
const lejos = [cb(X + 1, -4.8), sf(-8, -14), lb(-7)];

// ——— jugadas ———
const lbEntre = (d: Diagrama, x: number, y: number) => mueve(d, LB_D, x, y);
const slantFlat = mas(lbEntre(c3, 12.5, -5.6), pase(R.slant(Z, WY)), pase(R.flat(SL, SY)));
const curlFlat = mas(lbEntre(c3, 12.5, -5.6), pase(R.curl(Z, WY)), pase(R.flat(SL, SY)), retrocede(Z - 1));
const stick = mas(lbEntre(c3, 11, -5.4), pase(R.hitch(SL, SY)), pase(rbFlat), pase(R.go(Z, WY)), defT([[Z - 1, -7.3], [Z - 0.6, -14]]));
const smashR = mas(c2, pase(R.hitch(Z, WY)), pase(R.corner(SL, SY)));
const cbCorto = (d: Diagrama) => mueve(d, CB_D, Z - 1.6, -5.6, { lee: false });
const cbHondo = (d: Diagrama) => mas(mueve(d, CB_D, Z - 1, -12.4), defT([[Z - 1, -4.8], [Z - 1, -11.6]]));
// Boot: la línea y el RB a la derecha; el QB sale a la izquierda con el balón.
const bootCorta = pase([[3 * S, 0.3], [3 * S - 1, -3.6], [-15, -4]]), bootMedia = pase([[-SL, SY], [-SL, -8.5], [-19, -9]]), bootLarga = pase(R.go(X, WY));
const bootBase = mas(mueve(SB, 6, -9, 5.2, { balon: true }), ...pasos(true, false), finta([RB1, [3, 6.4], [GD, 3]]), carrera([[0, 2.9], [-3, 5], [-8.4, 5.2]]));
const ultimoIzq = de("DL", -3.4 * S, -2.4);
// Draw: la línea retrocede, los DL se abren por fuera y el RB va por el centro.
const drawBase = D([...SG.jugadores, dl(-2.5 * S), dl(-0.5 * S), dl(0.5 * S), dl(2.5 * S)]);
const abren = [defT([[-2.5 * S, -1.8], [-3.5 * S, 3.6]]), defT([[-0.5 * S, -1.8], [-2.4 * S, 2.6]]), defT([[0.5 * S, -1.8], [2.4 * S, 2.6]]), defT([[2.5 * S, -1.8], [3.5 * S, 3.6]])];
const centro = { x: -2.4, y: -6, w: 4.8, h: 7.4, color: "#38bdf8" };
// Veer (Pro Set): nadie bloquea al último DL del lado de la jugada.
const veerDef = [dl(-3.4 * S), dl(-1.5 * S), dl(0.5 * S), dl(2 * S), de("DL", 3.4 * S, -2.4), lb(-5), lb(0, -6.6), lb(5), cb(X + 1, -4.8), cb(Z - 1, -4.8), sf(0, -15)];
const VD = 15; // índice del DL sin bloqueo (derecha)
const veerBloq = [bloq([[-2 * S, -0.9], [-3.2 * S, -2]]), bloq([[-S, -0.9], [-1.5 * S, -2]]), bloq([[0, -0.9], [0.4 * S, -2]]), bloq([[S, -0.9], [1.9 * S, -2]]), bloq([[2 * S, -0.9], [-0.2, -5.2]]), bloq([[3 * S, 0.3], [4.6, -5.6]])];
const veer = D([...PRO.jugadores, ...veerDef], { trazos: veerBloq });
const veerRB = carrera([[2.4, 6], [1.2, 3.6], [GB, -4]]);
const cierra = defT([[3.4 * S - 0.6, -2], [GB + 1.2, 0.6]]);

export const DIBUJOS_J: Record<string, Dibujo> = {
  // ——— Situación ———
  "J1/1": { campo: true, acerca: true, tramo: [30, 40], recorrido: [30, 36], balon: 36, texto: "Tercer down" },
  "J1/2": { campo: true, tramo: [30, 40], balon: 37, patada: [37, 82] },
  "J1/3": { campo: true, sombra: [80, 100], balon: 88, texto: "Atacas →" },
  "J1/4": { campo: true, acerca: true, gol: true, balon: 94 },
  "J1/5": { campo: true, zonas: "izq", balon: 3 },
  "J1/q1": { campo: true, acerca: true, tramo: [30, 40], recorrido: [30, 35], balon: 35, texto: "Tercer down" },
  "J1/q2": { campo: true, balon: 85, texto: "Atacas →" },
  "JUV-01": { campo: true, acerca: true, tramo: [30, 40], recorrido: [30, 31], balon: 31, texto: "Tercer down" },
  "JUV-02": { campo: true, acerca: true, gol: true, balon: 93, texto: "Primer down" },
  "JUV-03": { campo: true, zonas: "izq", tacleo: -5, texto: "Atacas →" },
  // ——— Formaciones y frentes ———
  "J2/1": con(PRO, { foco: ["FB", "RB"] }), "J2/2": con(SB, { foco: ["RB", "WR"] }),
  "J2/3": con(SB, { zonas: [{ x: -21.5, y: -1, w: 15, h: 4, color: "#38bdf8" }] }),
  "J2/q1": sinL(PRO), "J2/q2": sinL(SB), "JUV-04": sinL(PRO), "JUV-05": sinL(espejo(SB)),
  "J3/1": mas(con(SG, { foco: ["QB", "C"] }), balon([[0, -0.2], [0, 4.6]])),
  "J3/2": mas(vs(SG, 1, { foco: ["QB"] }), finta([[0, 4.8], [-14, -12]]), finta([[0, 4.8], [14, -12]])),
  "J3/3": con(SG, { foco: ["WR"] }),
  "J3/q1": [sinL(SG), sinL(mueve(SG, 5, 0, 2.9))],
  "JUV-06": sinL(SG),
  "J4/1": con(D([...SB.jugadores, ...D43(1).map((j, i) => (i < 4 ? { ...j, t: String(i + 1) } : i < 7 ? { ...j, t: String(i - 3) } : j))]), { apaga: [...ofensivos, ...rango(18, 22)] }),
  "J4/2": con(D([...SB.jugadores, ...D34.map((j, i) => (i < 3 ? { ...j, t: String(i + 1) } : i < 7 ? { ...j, t: String(i - 2) } : j))]), { apaga: [...ofensivos, ...rango(18, 22)] }),
  "J4/3": con(vs(SB, 1), { zonas: [{ x: -10.5, y: -9.6, w: 21, h: 8.2 }] }),
  "J4/4": con(mueve(vs(SB, 1), S2, 3.2, -7.8), { zonas: [{ x: -10.5, y: -9.6, w: 21, h: 8.2 }], marcas: [{ x: -11, y: 3.4, texto: "6" }, { x: -12.4, y: -8, texto: "8" }] }),
  "J4/5": con(mueve(vs(SB, 2), LB_I, -SL - 1, -4.5), { zonas: [{ x: -8.8, y: -9.2, w: 17.6, h: 7.8 }], marcas: [{ x: -11, y: 3.4, texto: "6" }, { x: -10.4, y: -8, texto: "6" }] }),
  "J4/q1": con(sinL(D([...SB.jugadores, ...D34])), { apaga: [...ofensivos, ...rango(18, 22)] }),
  "J4/q2": con(sinL(mueve(vs(SB, 1), S2, 3.2, -7.8)), { zonas: [{ x: -10.5, y: -9.6, w: 21, h: 8.2 }] }),
  "JUV-07": con(sinL(vs(SB, 1)), { apaga: [...ofensivos, ...rango(18, 22)] }),
  "JUV-08": [con(sinL(vs(SB, 2)), { nombre: "4-3", apaga: [...ofensivos, ...rango(18, 22)] }), con(sinL(D([...SB.jugadores, ...D34])), { nombre: "3-4", apaga: [...ofensivos, ...rango(18, 22)] })],
  "JUV-09": con(sinL(D([...SG.jugadores, dl(-2.5 * S), dl(-0.5 * S), dl(0.5 * S), dl(2.5 * S), lb(0, -6.4), lb(-SL, -5), lb(SL, -5), cb(X + 1, -4.8), cb(Z - 1, -4.8), sf(-9, -14), sf(9, -14)])), { zonas: [{ x: -8.8, y: -8.6, w: 17.6, h: 7.2 }] }),
  // ——— Rutas de pase ———
  "J5/1": con(mas(SG, pase(R.hitch(Z, WY))), lineas(5)),
  "J5/2": con(mas(SG, pase(R.hitch(SL, SY), "hitch"), pase(R.curl(Z, WY), "curl")), lineas(5, 12)),
  "J5/3": con(mas(SG, pase(R.dig(Z, WY))), lineas(12)),
  "J5/4": [con(mas(SG, pase(R.hitch(Z, WY)), lanza([0, 6], R.hitch(Z, WY))), { nombre: "Sale pronto" }), con(mas(SG, pase(R.dig(Z, WY)), lanza([0, 6], R.dig(Z, WY))), { nombre: "Sale después" })],
  "J5/q1": con(mas(SG, pase(R.dig(SL, SY)), pase(R.hitch(X, WY)), pase(R.curl(Z, WY))), lineas(5, 12)),
  "J5/q2": con(mas(SG, pase(R.hitch(X, WY)), pase(R.curl(Z, WY))), lineas(5, 12)),
  "JUV-10": con(mas(SG, pase(R.curl(Z, WY))), lineas(5, 12)),
  "JUV-11": con(mas(SG, pase(R.dig(X, WY))), lineas(12)),
  "J6/1": con(mas(SG, pase(R.post(Z, WY))), { marcas: [{ x: 0, y: -19.5, texto: "Postes" }] }),
  "J6/2": con(mas(SG, pase(R.corner(SL, SY))), { marcas: [{ x: 18.5, y: -19.5, texto: "Esquina" }] }),
  "J6/3": mas(SG, pase(R.post(SL, SY), "post"), pase(R.corner(SL, SY), "corner")),
  "J6/q1": mas(SG, pase(R.corner(SL, SY)), pase(R.post(SL, SY))),
  "J6/q2": mas(SG, pase([[X, WY], [X, Y12], [X + 6.5, -18.5]])),
  "JUV-12": mas(SG, pase(R.corner(SL, SY))),
  "JUV-13": mas(SG, pase(R.post(-SL, SY)), pase(R.go(X, WY)), pase(R.corner(SL, SY))),
  "JUV-14": mas(SG, pase(R.hitch(X, WY)), pase(R.dig(-SL, SY)), pase(R.post(SL, SY)), pase(R.go(Z, WY))),
  "JUV-15": con(mas(SG, pase(R.post(Z, WY)), pase(R.dig(X, WY))), lineas(12)),
  // ——— Rutas de carrera ———
  "J7/1": mas(SB, ...pasos(false)), "J7/2": mas(con(SB, { foco: ["RB"] }), carrera([RB1, [0, 1.6]])),
  "J7/3": zone(false), "J7/4": zone(true),
  "J7/q1": zone(false), "J7/q2": [sinL(zone(true)), sinL(zone(false))],
  "JUV-16": sinL(espejo(zone(true))), "JUV-17": [sinL(mas(SB, ...pasos(false, false), izA)), sinL(power)],
  "J8/1": mas(SB, pullG), "J8/2": mas(SB, pullG, powerRB), "J8/3": mas(SB, pullG, pullT), "J8/4": mas(SB, pullG, pullT, counterRB),
  "J8/q1": sinL(counter), "J8/q2": sinL(power),
  "JUV-18": sinL(power), "JUV-19": sinL(espejo(mas(SB, ...frente([0, 1]), pullG, pullT))), "JUV-20": espejo(counter),
  "JUV-21": [sinL(zone(false)), sinL(power), sinL(counter)],
  // ——— Coberturas ———
  "J9/1": con(c1, { apaga: ofensivos, foco: ["S"] }), "J9/2": soloFondo(c1, [S1]), "J9/3": soloFondo(c2, [S1, S2]),
  "J9/4": mas(soloFondo(c2, [S1, S2]), defT([[9, -13.4], [5, -8.6]])),
  "J9/q1": sinL(con(c1, { apaga: ofensivos })), "J9/q2": sinL(mas(con(c2, { apaga: ofensivos }), defT([[9, -13.4], [5, -8.6]]))),
  "JUV-22": sinL(con(c2, { apaga: ofensivos })), "JUV-23": sinL(con(c1, { apaga: ofensivos })),
  "J10/1": con(soloFondo(c1, [S1]), { marcas: [{ x: -13, y: -18, texto: "Cover 1" }] }),
  "J10/2": mas(c1, defT([[X + 1, -5.4], [X, -0.8]]), defT([[Z - 1, -5.4], [Z, -0.8]]), defT([[-7, -6.8], [-SL, 0.2]]), defT([[5.5, -9.1], [SL, 0.2]])),
  "J10/3": mueve(mas(c1, pase(R.go(X, WY)), pase(R.go(Z, WY))), CB_I, X + 1.6, -10),
  "J10/q1": sinL(c1Cruce),
  "J10/q2": sinL(mueve(mueve(mas(c1, pase(R.go(X, WY)), pase(R.go(Z, WY))), CB_I, X + 1.6, -10), CB_D, Z - 1.4, -15.5)),
  "JUV-24": sinL(mas(c1, pase(R.cruza(Z, WY)), persigue(Z - 1, -4.8, [0, -7.4]), persigue(X + 1, -4.8, [X + 1, -13]), persigue(-7, -6.2, [-SL, -6]))),
  "JUV-25": sinL(mueve(mueve(mueve(mas(c1, pase(R.go(X, WY)), pase(R.go(Z, WY))), CB_D, Z - 1.6, -10), CB_I, X + 1.4, -15.5), S1, -6, -15)),
  "J11/1": con(soloFondo(c3Des, [CB_I, CB_D, S1]), { zonas: zonasC3 }), "J11/2": con(c3Des, { zonas: zonasC3 }),
  "J11/3": [con(c1, { nombre: "Cover 1", foco: ["CB"] }), con(c3, { nombre: "Cover 3", foco: ["CB"] })],
  "J11/4": [con(mas(c3, retrocede(Z - 1)), { nombre: "Retrocede: Cover 3" }), con(mas(c1, pase(R.cruza(Z, WY)), persigue(Z - 1, -4.8, [1, -7.4])), { nombre: "Persigue: Cover 1" })],
  "J11/5": con(c3Des, { zonas: [cortaCB(-1), cortaCB(1)] }),
  "J11/q1": sinL(c3Atras),
  "J11/q2": con(sinL(c3Des), { marcas: [{ x: -18, y: -3.2 }, { x: -18.5, y: -13 }] }),
  "JUV-26": sinL(mas(c3, pase(R.hitch(X, WY)), pase(R.hitch(Z, WY)), retrocede(X + 1), retrocede(Z - 1))),
  "JUV-27": sinL(c3Des),
  "J12/1": con(c2, { zonas: zonasC2 }), "J12/2": con(c2, { zonas: [cortaCB(-1), cortaCB(1)], foco: ["CB"] }),
  "J12/3": con(c2Des, { zonas: [huecoC2(1)] }),
  "J12/4": [con(soloFondo(c1Des, [S1]), { nombre: "Cover 1" }), con(soloFondo(c2Des, [S1, S2]), { nombre: "Cover 2" }), con(soloFondo(c3Des, [S1, CB_I, CB_D]), { nombre: "Cover 3" })],
  "J12/q1": sinL(c2Corto),
  "J12/q2": [sinL(c1Des), sinL(c2Des), sinL(c3Des)],
  "JUV-28": sinL(c2Corto),
  "JUV-29": con(sinL(c2Des), { marcas: [{ x: 18.5, y: -4.2 }, { x: 18.5, y: -10.5 }] }),
  "JUV-30": sinL(mas(D([...SG.jugadores, cb(Z - 1, -6.5)]), pase(R.hitch(Z, WY)), pase(R.go(SL, SY)), retrocede(Z - 1))),
  "J13/1": mas(D([...SG.jugadores, lb(14.5, -8.6)]), pase(R.hitch(Z, WY)), pase(R.curl(SL + 2.5, SY))),
  "J13/2": con(mas(D([...SG.jugadores, lb(14.5, -8.6)]), pase(R.hitch(Z, WY)), pase(R.curl(SL + 2.5, SY))), { apaga: [0, 1, 2, 3, 4, 5, 6, 7, 8] }),
  "J13/3": mas(decide, pase(outZ), pase(slantY), finta([[0.4, 5], [13, -4.6]])),
  "J13/4": mas(decide, pase(outZ), pase(slantY), defT([[14, -5.8], [18, -5]]), lanza([0, 6], slantY)),
  "J13/q1": sinL(mas(decide, pase(slantY), pase(outZ), defT([[14, -5.8], [18, -5]]))),
  "J13/q2": sinL(sobre(mas(decide, pase(outZ), pase(slantY)), ...lejos)),
  // ——— Playbook ———
  "J14/1": con(mas(SG, pase(R.slant(Z, WY), "slant"), pase(R.flat(SL, SY), "flat")), {}),
  "J14/2": con(slantFlat, { foco: ["LB"] }),
  "J14/3": mas(slantFlat, defT([[12.5, -6.3], [16, -3]]), lanza([0, 6], R.slant(Z, WY))),
  "J14/4": mas(slantFlat, lanza([0, 6], R.flat(SL, SY))),
  "J14/q1": sinL(mas(slantFlat, defT([[12.5, -6.3], [16, -3]]))),
  "J14/q2": sinL(espejo(lbEntre(slantFlat, 13, -6.6))),
  "JUV-31": sinL(espejo(mas(SG, pase(R.slant(Z, WY)), pase(R.flat(SL, SY))))),
  "JUV-32": sinL(espejo(mas(lbEntre(c3, 12.5, -5.6), pase(R.slant(Z, WY)), pase(R.flat(SL, SY))))),
  "JUV-33": sinL(espejo(mas(slantFlat, defT([[12.5, -6.3], [16, -3]])))),
  "J15/1": mas(SG, pase(R.curl(Z, WY), "curl"), pase(R.flat(SL, SY), "flat")),
  "J15/2": con(curlFlat, { foco: ["LB", "CB"] }),
  "J15/3": [con(mas(curlFlat, defT([[12.5, -6.3], [16, -3]]), lanza([0, 6], R.curl(Z, WY))), { nombre: "Sale: al curl" }), con(mas(curlFlat, lanza([0, 6], R.flat(SL, SY))), { nombre: "Se queda: a la flat" })],
  "J15/q1": sinL(mas(curlFlat, defT([[12.5, -6.3], [16, -3]]))),
  "J15/q2": sinL(espejo(mas(curlFlat, defT([[12.5, -6.3], [15.4, -10]])))),
  "JUV-34": sinL(espejo(mas(curlFlat, defT([[12.5, -6.3], [16, -3]])))),
  "JUV-35": sinL(mas(curlFlat, defT([[12.5, -6.3], [15.4, -10]]))),
  "J16/1": con(mas(SG, pase(R.hitch(SL, SY))), lineas(5)),
  "J16/2": mas(D([...SG.jugadores, cb(Z - 1, -4.8)]), pase(R.hitch(SL, SY)), pase(rbFlat), pase(R.go(Z, WY)), defT([[Z - 1, -5.4], [Z - 0.6, -14]])),
  "J16/3": mas(stick, defT([[11, -6], [14, -2]]), lanza([0, 6], R.hitch(SL, SY))),
  "J16/4": mas(stick, lanza([0, 6], rbFlat)),
  "J16/q1": sinL(mas(stick, defT([[11, -6], [14, -2]]))),
  "JUV-36": sinL(espejo(lbEntre(stick, 10.6, -5.2))),
  "JUV-37": mas(D([...SG.jugadores, cb(Z - 1, -4.8)]), pase(R.hitch(SL, SY)), pase(rbFlat), pase(R.go(Z, WY)), defT([[Z - 1, -5.4], [Z - 0.6, -14]])),
  "J17/1": smashR, "J17/2": con(smashR, { zonas: [huecoC2(1)] }),
  "J17/3": mas(cbCorto(smashR), lanza([0, 6], R.corner(SL, SY))), "J17/4": mas(cbHondo(smashR), lanza([0, 6], R.hitch(Z, WY))),
  "J17/q1": sinL(cbCorto(smashR)), "J17/q2": sinL(espejo(cbHondo(smashR))),
  "JUV-38": sinL(espejo(cbCorto(smashR))), "JUV-39": sinL(cbHondo(smashR)),
  "J18/1": mas(SB, ...pasos(true, false), finta([RB1, [3, 6.4], [GD, 3]]), finta([[0, 2.9], [1.6, 4.6]])),
  "J18/2": bootBase,
  "J18/3": mas(bootBase, bootCorta, bootMedia, bootLarga),
  "J18/4": mas(sobre(bootBase, ultimoIzq), bootCorta, bootMedia, bootLarga, defT([[-3.4 * S + 0.6, -2], [-1, 1.4]])),
  "J18/5": mas(sobre(bootBase, ultimoIzq), bootCorta, bootMedia, bootLarga, defT([[-3.4 * S, -1.6], [-8.2, 3.6]]), balon([[-8.6, 4.2], [-15, -3.2]])),
  "J18/q1": sinL(bootBase),
  "J18/q2": sinL(mas(sobre(bootBase, ultimoIzq), bootCorta, bootMedia, bootLarga, defT([[-3.4 * S, -1.6], [-8.2, 3.6]]))),
  "JUV-40": sinL(espejo(mas(bootBase, bootCorta, bootMedia, bootLarga))),
  "JUV-41": sinL(espejo(mas(sobre(bootBase, ultimoIzq, cb(X + 1.5, -15.5), lb(-15, -8.6)), bootCorta, bootMedia, bootLarga, defT([[-3.4 * S + 0.6, -2], [-1, 1.4]])))),
  "J19/1": mas(drawBase, ...atras), "J19/2": con(mas(drawBase, ...atras, ...abren), { zonas: [centro] }),
  "J19/3": mas(drawBase, ...atras, ...abren, balon([[0.6, 6], [2.8, 6]]), carrera([[3.4, 6], [1, 3], [0.4, -6]])),
  "J19/q1": sinL(mas(drawBase, ...atras, ...abren, balon([[0.6, 6], [2.8, 6]]), carrera([[3.4, 6], [1, 3], [0.4, -6]]))),
  "JUV-42": sinL(mueve(mas(drawBase, ...atras, ...abren), 6, 1.8, 6.2)),
  "J20/1": con(mueve(veer, VD, 3.4 * S, -2.4, { lee: true }), { apaga: defensa.filter((i) => i !== VD) }),
  "J20/2": mas(veer, veerRB, balon([[0.8, 3.4], [1.6, 4.4]])),
  "J20/3": mas(veer, cierra, carrera([[0, 2.9], [3, 3.4], [3.4 * S + 3.4, 0], [3.4 * S + 4, -4]])),
  "J20/4": mas(veer, veerRB),
  "J20/q1": sinL(mas(veer, cierra)), "J20/q2": sinL(espejo(veer)),
  "JUV-43": sinL(espejo(mas(veer, cierra))), "JUV-44": sinL(veer), "JUV-45": sinL(veer),
};

/** Tocar al jugador i (o la ruta que corre) cuenta como la opción m[i]. */
const porJug = (m: Record<number, string>, resto?: (b: Extract<Blanco, { tipo: "jugador" }>) => string | null) => (b: Blanco) =>
  b.tipo === "jugador" ? m[b.i] ?? resto?.(b) ?? null : null;
const porIdx = (tipo: "trazo" | "marca" | "dibujo", l: (string | null)[]) => (b: Blanco) =>
  b.tipo === tipo ? l[b.i] ?? null : tipo === "trazo" && b.tipo === "jugador" && b.trazo !== undefined ? l[b.trazo] ?? null : null;
const lado = (b: Blanco) => (b.tipo === "jugador" && !b.de ? ({ 8: "Izquierdo", 9: "Izquierdo", 10: "Derecho" } as Record<number, string>)[b.i] ?? null : null);
const pullTr = (b: Blanco) => (b.tipo === "trazo" && b.i === 4 ? "El que cruza por detrás de la línea" : null);
const verQB = (qb: number, rb: number) => porJug({ [qb]: "Quarterback", [rb]: "Corredor" });

export const TOQUES_J: Record<string, (b: Blanco) => string | null> = {
  "J2/q2": lado,
  "J3/q1": porIdx("dibujo", ["QB unas 5 yardas atrás", "QB pegado al centro"]),
  "J5/q1": porIdx("trazo", ["La que corta al centro", "La que voltea a 5 yardas", "La que voltea a 12 yardas"]),
  "J6/q1": porIdx("trazo", ["La que corta hacia la esquina", "La que corta hacia el centro"]),
  "J7/q2": porIdx("dibujo", ["El corredor va por fuera", "El corredor va por el centro"]),
  "J8/q2": (b) => pullTr(b) ?? porJug({ 1: "El que cruza por detrás de la línea" }, (j) => (j.i < 6 && j.i !== 1 ? "Cualquiera que bloquea de frente" : null))(b),
  "J10/q2": (b) => porJug({ 7: "El que rebasó a su defensivo", 10: "El que sigue cubierto" })(b) ?? porIdx("trazo", ["El que rebasó a su defensivo", "El que sigue cubierto"])(b),
  "J11/q2": porIdx("marca", ["El punto corto de la orilla", "El punto profundo"]),
  "J12/q2": porIdx("dibujo", ["Uno al fondo", "Dos al fondo", "Tres al fondo"]),
  "J13/q1": porIdx("trazo", ["La que dejó sola", "La de la orilla"]),
  "J13/q2": porJug({ 11: "El defensivo que está entre las dos rutas" }, (j) => (j.de ? "Otro defensivo" : null)),
  "J14/q1": porIdx("trazo", ["Slant", "Flat"]), "J14/q2": porIdx("trazo", ["Slant", "Flat"]),
  "J15/q1": porIdx("trazo", ["Curl", "Flat"]), "J15/q2": porIdx("trazo", ["Curl", "Flat"]),
  "J16/q1": porIdx("trazo", ["Receptor de adentro", "Corredor", null]),
  "J17/q1": porIdx("trazo", ["Hitch", "Corner"]), "J17/q2": porIdx("trazo", ["Hitch", "Corner"]),
  "J18/q1": verQB(6, 7),
  "J18/q2": porIdx("trazo", [null, null, null, null, null, null, null, "La corta", "La media", "La larga"]),
  "J20/q1": verQB(6, 8), "J20/q2": verQB(6, 8),
  "JUV-08": porIdx("dibujo", ["4-3", "3-4"]),
  "JUV-13": porIdx("trazo", ["La que corta hacia el centro", "La recta", "La que corta hacia la esquina"]),
  "JUV-14": porIdx("trazo", ["Hitch", "Dig", "Post", "Go"]),
  "JUV-15": porIdx("trazo", ["Post", "Dig"]),
  "JUV-17": porIdx("dibujo", ["Todos dan el mismo paso", "Uno cruza por detrás"]),
  "JUV-21": porIdx("dibujo", ["Nadie jala", "Jala uno", "Jalan dos"]),
  "JUV-23": porJug({ [S1]: "El que está detrás de todos", [S2]: "El que está cerca de los apoyadores" }),
  "JUV-25": (b) => porJug({ 10: "Derecho", 7: "Izquierdo" })(b) ?? porIdx("trazo", ["Izquierdo", "Derecho"])(b),
  "JUV-27": porJug({ [CB_I]: "Uno de los tres del fondo", [CB_D]: "Uno de los tres del fondo", [S1]: "Uno de los tres del fondo" },
    (j) => (!j.de ? null : j.i <= 14 ? "Uno de la línea defensiva" : "Un apoyador")),
  "JUV-29": porIdx("marca", ["Donde está el esquinero", "Detrás del esquinero"]),
  "JUV-30": porIdx("trazo", ["La corta", "La profunda"]),
  "JUV-32": porJug({ [LB_D]: "Apoyador de ese lado", [S1]: "Safety", [S2]: "Safety" }, (j) => (j.de ? "Defensivo del otro lado" : null)),
  "JUV-33": porIdx("trazo", ["Slant", "Flat"]),
  "JUV-34": porIdx("trazo", ["Curl", "Flat"]), "JUV-35": porIdx("trazo", ["Curl", "Flat"]),
  "JUV-36": porIdx("trazo", ["Receptor de adentro", "Corredor", null]),
  "JUV-38": porIdx("trazo", ["Hitch", "Corner"]), "JUV-39": porIdx("trazo", ["Hitch", "Corner"]),
  "JUV-41": porIdx("trazo", [null, null, null, null, null, null, null, "La corta", "La media", "La larga"]),
  "JUV-43": verQB(6, 8), "JUV-44": verQB(6, 8),
  "JUV-45": porJug({ [VD]: "El último de la línea, a la derecha" }, (j) => (j.de && j.i < 16 ? "Otro defensivo de la línea" : null)),
};

// Piezas que reusa College.
export { D, con, mas, sobre, mueve, espejo, sinL, rango, LINEA, X, Z, SL, WY, SY, SG, R, pase, defT, balon, carrera, finta, bloq, lanza, lineas, pasos, frente, atras, OL_X, GA, GB, GD, dl, lb, cb, sf, Y5, Y12, porJug, porIdx, CB_I, CB_D, S1, S2, ofensivos, defensa, soloFondo, retrocede, persigue, zonasC2, cortaCB, huecoC2 };
