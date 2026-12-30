/**
 * Dibujos de QB Infantil: uno por pantalla ("0.1/1"), por pregunta de lección ("0.1/q1")
 * y por pregunta del banco ("INF-01"). Lo describe el hilo de contenido; aquí se dibuja.
 * Coordenadas como en formaciones.ts: x a la derecha, y > 0 ofensiva, y < 0 defensa.
 */
import { S, de, of, type Diagrama, type Jugador, type Trazo } from "./formaciones";

/** Vista del campo completo (100 yardas + zonas), para las lecciones del juego. */
export type VistaCampo = { campo: true; zonas?: "ambas" | "der" | "izq"; flecha?: "der" | "izq"; yarda?: number; recorrido?: [number, number]; tramo?: [number, number]; balon?: number; downs?: boolean; texto?: string; nuevo?: boolean; acerca?: boolean;
  /** Juvenil: sombra sin letrero, patada de despeje, tacleo dentro de una zona y acercamiento a la zona de anotación. */
  sombra?: [number, number]; patada?: [number, number]; tacleo?: number; gol?: boolean };
/** Lo que el niño toca en el dibujo, para preguntas "Toca a…". */
export type Blanco = { tipo: "jugador"; i: number; t: string; de: boolean; trazo?: number } | { tipo: "trazo"; i: number } | { tipo: "marca"; i: number } | { tipo: "gap"; k: string } | { tipo: "dibujo"; i: number } | { tipo: "campo"; lado: "izq" | "der" };
export type Dibujo = Diagrama | Diagrama[] | VistaCampo;
export const esCampo = (d: Dibujo): d is VistaCampo => !Array.isArray(d) && "campo" in d;

const D = (j: Jugador[], x: Partial<Diagrama> = {}): Diagrama => ({ nombre: "", nivel: "Infantil", nota: "", jugadores: j, ...x });
const espejo = (d: Diagrama): Diagrama => ({
  ...d, jugadores: d.jugadores.map((j) => ({ ...j, x: -j.x })),
  trazos: d.trazos?.map((t) => ({ ...t, p: t.p.map(([x, y]) => [-x, y] as [number, number]) })),
  marcas: d.marcas?.map((m) => ({ ...m, x: -m.x })), zonas: d.zonas?.map((z) => ({ ...z, x: -z.x - z.w })),
  gapsLado: d.gapsLado ? ((-d.gapsLado) as 1 | -1) : undefined,
  resaltaGaps: d.resaltaGaps?.map((g) => g.replace(/[+-]$/, (s) => (s === "+" ? "-" : "+"))),
});
const con = (d: Diagrama, x: Partial<Diagrama>): Diagrama => ({ ...d, ...x });
const mas = (d: Diagrama, ...t: Trazo[]): Diagrama => ({ ...d, trazos: [...(d.trazos ?? []), ...t] });

// ——— ofensiva ———
const LINEA: Jugador[] = [
  { t: "T", x: -2 * S, y: 0, tipo: "ol" }, { t: "G", x: -S, y: 0, tipo: "ol" }, { t: "C", x: 0, y: 0, tipo: "ol", balon: true },
  { t: "G", x: S, y: 0, tipo: "ol" }, { t: "T", x: 2 * S, y: 0, tipo: "ol" },
];
const TE = (l = 1): Jugador => ({ t: "TE", x: l * 3 * S, y: 0.3 });
const QB = of("QB", 0, 2.9);
const WX = -15, WZ = 15, WY = 0.3;
const I_OF: Jugador[] = [...LINEA, TE(), QB, of("FB", 0, 5.8), of("RB", 0, 8.7), of("WR", WX, WY), of("WR", WZ, WY)];
const WT_OF: Jugador[] = [...LINEA, TE(), QB, of("WB", 3 * S + 2.9, 2), of("FB", 0, 5.8), of("RB", -S * 1.3, 5.8), of("WR", WX, WY)];
const DW_OF: Jugador[] = [...LINEA, TE(), TE(-1), QB, of("WB", 3 * S + 2.9, 2), of("WB", -3 * S - 2.9, 2), of("FB", 0, 5.8)];
const I = D(I_OF), WT = D(WT_OF), DW = D(DW_OF);

// ——— defensa (DL a -2.4, LB a -6) ———
const dl = (x: number) => de("DL", x, -2.4);
const lb = (x: number, y = -6) => de("LB", x, y);
const FONDO = (dos = true): Jugador[] => [de("CB", WX + 1, -5), de("CB", WZ - 1, -5), ...(dos ? [de("S", -6, -11), de("S", 6, -11)] : [de("S", 0, -11)])];
const F52 = [dl(-3 * S), dl(-1.5 * S), dl(0), dl(1.5 * S), dl(3 * S), lb(-3.2), lb(3.2), ...FONDO()];
const F62 = [dl(-3.3 * S), dl(-1.6 * S), dl(-0.5 * S), dl(0.5 * S), dl(1.6 * S), dl(3.3 * S), lb(-3), lb(3), ...FONDO(false)];
const F44 = [dl(-2.5 * S), dl(-0.5 * S), dl(0.5 * S), dl(2.5 * S), lb(-3.6 * S, -4.5), lb(-2.5), lb(2.5), lb(3.6 * S, -4.5), ...FONDO(false)];
const idx = (j: Jugador[], f: (x: Jugador) => boolean) => j.map((x, i) => (f(x) ? i : -1)).filter((i) => i >= 0);
const frente = (f: Jugador[], nombre: string, x: Partial<Diagrama> = {}) => {
  const j = [...I_OF, ...f];
  return D(j, { nombre, apaga: idx(j, (p) => p.tipo !== "de" || p.t === "CB" || p.t === "S"), ...x });
};
const veintidos = D([...I_OF, ...F52]);
const ofensivos = idx(veintidos.jugadores, (p) => p.tipo !== "de"), defensivos = idx(veintidos.jugadores, (p) => p.tipo === "de");

// ——— huecos ———
const GX: Record<string, number> = { A: 0.5 * S, B: 1.5 * S, C: 2.5 * S, D: 3.6 * S };
const linea2 = D([...LINEA, TE(), TE(-1), QB], { gaps: true, zoom: true });
const linea1 = D([...LINEA, TE(), QB], { zoom: true });
const huecoGap = (g: string, d: Diagrama = linea1) => con(d, { gaps: true, gapsOcultos: true, resaltaGaps: [g] });
/** Línea contra DL puestos en ciertos huecos del lado derecho. */
const ocupa = (gaps: string[], x: Partial<Diagrama> = {}) => D([...LINEA, TE(), QB, ...gaps.map((g) => dl(GX[g]))], { zoom: true, gaps: true, gapsLado: 1, ...x });

// ——— rutas ———
type P = [number, number];
const sg = (x: number) => (x > 0 ? 1 : -1);
const R = {
  go: (x: number, y = WY): P[] => [[x, y], [x, -13]],
  slant: (x: number, y = WY): P[] => [[x, y], [x, -2], [x - sg(x) * 7, -8]],
  out: (x: number, y = WY): P[] => [[x, y], [x, -5], [x + sg(x) * 3.5, -5]],
  curl: (x: number, y = WY): P[] => [[x, y], [x, -5.5], [x - sg(x) * 1.2, -4.4]],
  flat: (x: number, y = WY): P[] => [[x, y], [x, -1], [x + sg(x) * 3.5, -1.8]],
};
const pase = (p: P[], etiqueta?: string): Trazo => ({ tipo: "pase", p, etiqueta });
const flatFB = (l = 1, etiqueta?: string): Trazo => pase([[0, 5.8], [l * 4, 4.6], [l * 11, 2.2]], etiqueta);
const conRuta = (d: Diagrama, ...t: Trazo[]) => mas(d, ...t);

// ——— carreras y bloqueos ———
const RB: P = [0, 8.7];
const carrera = (p: P[]): Trazo => ({ tipo: "carrera", p });
const bloq = (p: P[]): Trazo => ({ tipo: "bloqueo", p });
const OL_X = [-2 * S, -S, 0, S, 2 * S];
const empujan = OL_X.map((x) => bloq([[x, -0.9], [x, -2.2]]));
const atras = OL_X.map((x) => pase([[x, 1.1], [x * 0.85, 2.3]]));
const aLaDerecha = [...OL_X, 3 * S].map((x) => bloq([[x + 0.5, -0.8], [x + 2.6, -2.2]]));
const dive = carrera([RB, [GX.A, 3.6], [GX.A, -4]]);
const sweep = carrera([RB, [5, 7.6], [3.6 * S + 2, 3], [3.6 * S + 2.6, -4]]);
const trapDL = de("DL", -1.1 * S, 2.0);
const trapPull = bloq([[S, 1.1], [S - 0.6, 1.45], [-0.3 * S, 1.45], [-0.75 * S, 1.8]]);
const trapRB = carrera([RB, [-0.5 * S, 3.6], [-0.5 * S, -4]]);
const ballSnap: Trazo = { tipo: "balon", p: [[0, -0.2], [0, 1.6]] };

// ——— coberturas ———
const def52 = D([...I_OF, ...F52]);
const cruza = (x: number): P[] => [[x, WY], [x, -4], [x - sg(x) * 22, -7]];
const sigue = (x: number): Trazo => ({ tipo: "defensa", p: [[x - sg(x) * 1, -5.6], [x - sg(x) * 20, -8.4]] });
const zonaCB = (x: number) => ({ x: x - 5, y: -9, w: 10, h: 6.5 });

// ——— jugadas ———
const vs62B = [dl(-3.3 * S), dl(-1.6 * S), dl(-0.5 * S), dl(0.5 * S), dl(2.5 * S), dl(3.5 * S), lb(-3), lb(3), ...FONDO(false)];
const diveB = D([...I_OF, ...vs62B], { gaps: true, gapsLado: 1 });
const WT52 = [...WT_OF, dl(-3 * S), dl(-1.5 * S), dl(0), dl(1.5 * S), dl(2.6 * S), lb(-3.2), lb(3.2), de("DL", 3 * S + 5.8, -2.4, true), ...FONDO(false)];
const sweepWT = carrera([[-S * 1.3, 5.8], [3, 6.4], [3 * S + 8, 3], [3 * S + 9.5, -4]]);
const wbBloq = bloq([[3 * S + 3.4, 1.2], [3 * S + 5.3, -1.6]]);
const deLlega: Trazo = { tipo: "defensa", p: [[3 * S + 6.4, -1.3], [3 * S + 8.6, 2.4]] };
const cb = (x: number, y: number) => de("CB", x, y);
const curlI = conRuta(I, pase(R.curl(WX)), pase(R.curl(WZ)));
const goI = conRuta(I, pase(R.go(WX)), pase(R.go(WZ)));
const flood = (l = 1) => conRuta(I, pase(R.go(l * WZ), "Largo"), pase(R.out(l * 3 * S, 0.3), "Medio"), flatFB(l, "Corto"));
const floodSin = (l = 1) => conRuta(I, pase(R.go(l * WZ)), pase(R.out(l * 3 * S, 0.3)), flatFB(l));
const sobre = (d: Diagrama, ...j: Jugador[]) => con(d, { jugadores: [...d.jugadores, ...j] });

export const DIBUJOS: Record<string, Dibujo> = {
  // 0 · El juego
  "0.1/1": { campo: true, yarda: 50 }, "0.1/2": { campo: true, zonas: "ambas" }, "0.1/3": { campo: true, zonas: "der", recorrido: [35, 105], balon: 105 },
  "0.1/q1": { campo: true, flecha: "der" }, "INF-01": { campo: true, flecha: "izq", zonas: "izq", recorrido: [70, -5], balon: -5 },
  "0.2/1": con(veintidos, { sinLetras: true }), "0.2/2": con(veintidos, { sinLetras: true, apaga: defensivos }),
  "0.2/3": con(veintidos, { sinLetras: true, apaga: ofensivos }), "0.2/q1": con(veintidos, { sinLetras: true }),
  "0.3/1": con(veintidos, { zonas: [{ x: -21.5, y: -2, w: 43, h: 1, color: "#38bdf8" }] }), "0.3/2": con(veintidos, { foco: ["C"] }),
  "0.3/3": mas(con(veintidos, { foco: ["C", "QB"] }), ballSnap), "0.3/q1": con(veintidos, { foco: ["C"] }),
  "INF-31": con(veintidos, { sinLetras: true }),
  "0.4/1": { campo: true, downs: true, balon: 30, tramo: [30, 40] }, "0.4/2": { campo: true, acerca: true, tramo: [30, 40], balon: 30 },
  "0.4/3": { campo: true, acerca: true, tramo: [30, 40], recorrido: [30, 43], balon: 43, nuevo: true },
  "0.4/q1": { campo: true, acerca: true, tramo: [30, 40], recorrido: [30, 36], balon: 36, texto: "Avanzó en 1 down" },
  "INF-02": { campo: true, acerca: true, tramo: [30, 40], recorrido: [30, 37], balon: 37, texto: "Avanzó en 2 downs" },
  "INF-03": { campo: true, acerca: true, tramo: [30, 40], recorrido: [30, 43], balon: 43, texto: "Avanzó en 3 downs" },
  "INF-33": { campo: true, acerca: true, tramo: [30, 40], recorrido: [30, 38], balon: 38, texto: "Ya usó los 4 downs" },
  "0.5/1": con(I, { foco: ["QB", "C"] }), "0.5/2": mas(con(I, { foco: ["QB", "C"] }), ballSnap),
  "0.5/3": mas(con(I, { foco: ["QB"] }), { tipo: "balon", p: [[0.8, 3.6], [1.4, 8]], etiqueta: "Entregar" }, pase([[0.6, 2], [9, -10]], "Lanzar"), { ...carrera([[-0.8, 2.6], [-7, -3]]), etiqueta: "Correr" }),
  "0.5/q1": con(I, { sinLetras: true }),
  "INF-32": mas(con(I, { foco: ["QB", "RB"] }), { tipo: "balon", p: [[0, -0.2], [0, 1.6]] }, { tipo: "balon", p: [[0.6, 3.8], [0.6, 7.6]] }),
  // 1 · Formaciones y huecos
  "1.1/1": con(linea1, { foco: ["T", "G", "C", "QB"] }), "1.1/2": con(linea1, { foco: ["C", "G"] }), "1.1/3": con(linea1, { foco: ["T", "G", "C"] }),
  "1.1/q1": con(D([...LINEA, QB], { zoom: true }), { sinLetras: true, foco: ["C"] }),
  "INF-36": con(D([...LINEA, QB], { zoom: true }), { sinLetras: true, apaga: [0, 1, 2, 4, 5] }),
  "1.2/1": con(I, { foco: ["RB", "FB"] }), "1.2/2": con(I, { foco: ["WR"] }), "1.2/3": con(I, { foco: ["TE"] }), "1.2/q1": con(I, { sinLetras: true }),
  "INF-35": con(I, { sinLetras: true }),
  "1.3/1": con(I, { foco: ["TE"], zonas: [{ x: 0.3, y: -1.2, w: 21, h: 11 }] }),
  "1.3/2": con(linea1, { marcas: [{ x: 2 * S, y: -2.8, texto: "3" }, { x: -1.5 * S, y: -2.8, texto: "2" }] }),
  "1.3/q1": con(espejo(I), { sinLetras: true }), "INF-04": con(espejo(I), { sinLetras: true }),
  "1.4/1": con(linea2, { resaltaGaps: ["A", "B"] }), "1.4/2": con(linea2, { resaltaGaps: ["A"] }), "1.4/3": con(linea2, { resaltaGaps: ["B"] }),
  "1.4/q1": huecoGap("B+"), "INF-07": huecoGap("A-"),
  "1.5/1": con(linea2, { resaltaGaps: ["C"] }), "1.5/2": con(linea2, { resaltaGaps: ["D"] }), "1.5/3": linea2, "1.5/q1": con(linea1, { gaps: true, gapsOcultos: true }),
  "INF-08": huecoGap("D-", espejo(linea1)), "INF-09": huecoGap("C-", espejo(linea1)),
  "1.6/1": I, "1.6/2": con(I, { foco: ["QB", "FB", "RB"] }), "1.6/q1": I, "1.6/q2": con(I, { sinLetras: true }), "INF-34": I,
  "1.7/1": con(WT, { foco: ["WB", "TE"] }), "1.7/2": WT, "1.7/q1": WT, "INF-05": espejo(WT),
  "1.8/1": DW, "1.8/2": con(DW, { zonas: [{ x: -21, y: -1.2, w: 20.6, h: 9 }, { x: 0.4, y: -1.2, w: 20.6, h: 9, color: "#38bdf8" }] }),
  "1.8/q1": DW, "1.8/q2": [con(I, { nombre: "I" }), con(WT, { nombre: "Wing T" }), con(DW, { nombre: "Double Wing" })], "INF-06": DW,
  "1.9/1": frente(F52, "5-2", { foco: ["DL"] }), "1.9/2": frente(F52, "5-2", { foco: ["LB"] }),
  "1.9/3": frente(F52.map((j, i) => (i < 5 ? { ...j, t: String(i + 1) } : i < 7 ? { ...j, t: String(i - 4) } : j)), "5-2"),
  "1.9/4": [frente(F62, "6-2"), frente(F44, "4-4")],
  "1.9/q1": frente(F62, "Frente"), "1.9/q2": frente(F44, "Frente"), "INF-12": frente(F52, "Frente"),
  "INF-37": con(frente(F44, "Frente"), { sinLetras: true }), "INF-38": con(frente(F62, "Frente"), { sinLetras: true }),
  "1.10/1": con(ocupa(["B", "C"]), { gapsLado: undefined }), "1.10/2": ocupa(["B", "C"], { resaltaGaps: ["A"] }),
  "1.10/3": mas(ocupa(["B", "C"], { resaltaGaps: ["A"] }), carrera([[GX.A, 3.4], [GX.A, -4.5]])),
  "1.10/q1": ocupa(["B", "C"], { gapsOcultos: true }), "1.10/q2": ocupa(["A", "C"], { gapsOcultos: true }),
  "INF-10": espejo(ocupa(["A", "B"], { gapsOcultos: true })), "INF-11": espejo(ocupa(["B", "C"], { gapsOcultos: true })),
  "INF-39": D([...LINEA, TE(), QB, dl(GX.A)], { zoom: true }),
  // 2 · Rutas de pase
  "2.1/1": conRuta(I, pase(R.out(WZ))), "2.1/2": con(conRuta(I, pase(R.out(WZ))), { marcas: [{ x: WZ, y: -5 }] }), "2.1/q1": con(conRuta(I, pase(R.out(WZ))), { marcas: [{ x: WZ, y: WY + 0.1 }, { x: WZ, y: -5 }, { x: WZ + 3.5, y: -5 }] }),
  "INF-42": con(conRuta(I, pase(R.slant(WZ))), { marcas: [{ x: WZ, y: WY + 0.1 }, { x: WZ, y: -2 }, { x: WZ - 7, y: -8 }] }),
  "2.2/1": conRuta(I, pase(R.go(WZ))), "2.2/q1": conRuta(I, pase(R.go(WX)), pase(R.out(WZ))),
  "2.3/1": con(conRuta(I, pase(R.slant(WZ))), { zonas: [{ x: -1.2, y: -12, w: 2.4, h: 10, color: "#38bdf8" }] }), "2.3/q1": conRuta(I, pase(R.go(WX)), pase(R.slant(WZ))),
  "2.4/1": conRuta(con(I, { foco: ["FB"] }), flatFB()), "2.4/2": conRuta(I, pase([[0, 8.7], [-4, 7.6], [-13, 5.4]]), pase(R.flat(3 * S, 0.3))),
  "2.4/q1": conRuta(I, pase(R.slant(WZ)), flatFB()),
  "2.5/1": con(conRuta(I, pase(R.out(WZ))), { marcas: [{ x: WZ - 2.2, y: -2.4, texto: "5" }] }), "2.5/2": conRuta(I, flatFB(), pase(R.out(WZ))), "2.5/q1": conRuta(I, flatFB(), pase(R.out(WZ))),
  "2.6/1": conRuta(I, pase(R.curl(WZ))),
  "2.6/2": conRuta(I, pase(R.go(WZ), "Go"), pase([[WZ, WY], [WZ, -2], [WZ - 7, -8]], "Slant"), pase(R.flat(WZ), "Flat"), pase(R.out(WZ)), pase(R.curl(WZ))),
  "2.6/q1": conRuta(I, pase(R.go(WZ)), pase(R.slant(WZ)), pase(R.flat(WZ)), pase(R.out(WZ)), pase(R.curl(WZ))),
  "2.6/q2": conRuta(I, pase(R.go(WZ)), pase(R.slant(WZ)), pase(R.flat(WZ)), pase(R.out(WZ)), pase(R.curl(WZ))),
  "INF-13": conRuta(I, pase(R.go(WX))), "INF-14": conRuta(I, pase(R.slant(WX))), "INF-15": conRuta(I, flatFB()),
  "INF-16": conRuta(I, pase(R.out(WX))), "INF-17": conRuta(I, pase(R.curl(WX))), "INF-18": conRuta(I, pase(R.slant(WX)), pase(R.out(WZ))),
  "INF-40": con(conRuta(I, pase(R.go(WZ)), pase(R.flat(WZ)), pase(R.curl(WX))), { zonas: [{ x: -21.5, y: -5.9, w: 43, h: 0.6, color: "#fff" }], marcas: [{ x: -4, y: -7, texto: "5 yardas" }] }),
  "INF-41": conRuta(I, pase(R.slant(WX)), pase(R.go(WZ)), flatFB(), pase(R.out(3 * S, 0.3))),
  // 3 · Rutas de carrera
  "3.1/1": mas(I, ...empujan), "3.1/2": mas(I, ...atras), "3.1/q1": mas(I, ...atras), "3.1/q2": mas(I, ...empujan), "INF-19": mas(WT, ...atras),
  "3.2/1": mas(con(I, { foco: ["RB"] }), dive), "3.2/2": mas(con(I, { gaps: true, resaltaGaps: ["A", "B"] }), dive), "3.2/q1": mas(I, dive),
  "INF-43": D([...I_OF, dl(GX.A), dl(GX.B), dl(-GX.A), dl(3.4 * S), dl(-3.4 * S), lb(-2.5), lb(2.5), lb(-3.6 * S, -4.5), lb(3.6 * S, -4.5), ...FONDO(false)], { gaps: true, gapsOcultos: true }),
  "3.3/1": mas(I, ...aLaDerecha, sweep), "3.3/2": mas(con(I, { gaps: true, resaltaGaps: ["D+"] }), sweep), "3.3/q1": mas(I, ...aLaDerecha, sweep),
  "INF-20": espejo(mas(I, ...aLaDerecha, sweep)),
  "3.4/1": mas(sobre(I, trapDL), { tipo: "defensa", p: [[-1.5 * S, -2.4], [-1.25 * S, 0.6]] }), "3.4/2": mas(sobre(I, trapDL), trapPull),
  "3.4/3": mas(sobre(I, trapDL), trapPull, trapRB), "3.4/q1": mas(sobre(I, trapDL), trapPull, trapRB), "INF-21": mas(sobre(I, trapDL), trapPull, trapRB),
  // 4 · Coberturas
  "4.1/1": con(def52, { foco: ["CB", "WR"] }), "4.1/2": con(def52, { foco: ["S"] }), "4.1/q1": con(def52, { sinLetras: true, apaga: ofensivos }),
  "4.2/1": mas(D([...I_OF, cb(WZ, -4.6)]), pase(cruza(WZ)), sigue(WZ)),
  "4.2/2": con(mas(D([...I_OF, cb(WZ, -4.6)]), pase(cruza(WZ))), { zonas: [zonaCB(WZ)] }),
  "4.2/3": con(def52, { zonas: [zonaCB(WX + 1), zonaCB(WZ - 1), { x: -12, y: -14, w: 11, h: 6 }, { x: 1, y: -14, w: 11, h: 6 }], foco: ["CB", "S", "QB"] }),
  "4.2/q1": mas(D([...I_OF, cb(WZ, -4.6)]), pase(cruza(WZ)), sigue(WZ)),
  "4.2/q2": mas(D([...I_OF, cb(WZ, -4.6)]), pase(cruza(WZ))),
  "INF-22": mas(D([...I_OF, cb(WX, -4.6), cb(WZ, -4.6)]), pase([[WX, WY], [WX, -4], [8, -9]]), pase(cruza(WZ)), { tipo: "defensa", p: [[WX + 1, -5.4], [6, -10.6]] }, sigue(WZ)),
  "INF-23": mas(D([...I_OF, cb(WX, -4.6), cb(WZ, -4.6)]), pase([[WX, WY], [WX, -4], [8, -9]]), pase(cruza(WZ))),
  "INF-24": mas(D([...I_OF, cb(WZ, -4.6)]), pase([[WZ, WY], [WZ, -4], [-19, -6]])),
  // 5 · Playbook
  "5.1/1": con(diveB, { resaltaGaps: ["A", "B"], gapsLado: undefined }), "5.1/2": mas(con(diveB, { resaltaGaps: ["B+"] }), carrera([RB, [GX.B, 3.6], [GX.B, -4]])),
  "5.1/q1": con(diveB, { gapsOcultos: true }),
  "INF-25": espejo(D([...I_OF, dl(1.5 * S), dl(3 * S), dl(-0.6 * S), dl(-2.6 * S), dl(-3.6 * S), lb(-3.2), lb(3.2), ...FONDO()], { gaps: true, gapsLado: 1, gapsOcultos: true })),
  "5.2/1": D(WT52), "5.2/2": mas(D(WT52, { gaps: true, gapsLado: 1, resaltaGaps: ["D"] }), wbBloq, sweepWT), "5.2/3": mas(D(WT52), deLlega),
  "5.2/q1": mas(D(WT52), wbBloq), "INF-44": D(WT52.map((j) => ({ ...j, lee: false }))),
  "INF-26": espejo(mas(D([...DW_OF, ...F62.slice(0, 5), de("DL", 3 * S + 5.8, -2.4, true), ...F62.slice(6)]), deLlega, carrera([[0, 5.8], [4, 6.2], [3 * S + 7, 3.4]]))),
  "5.3/1": curlI, "5.3/2": sobre(curlI, cb(WX - 1.5, -4.6)), "5.3/q1": sobre(curlI, cb(WX - 1.5, -4.6)),
  "INF-27": sobre(conRuta(WT, pase(R.curl(WX)), pase(R.curl(3 * S, 0.3))), cb(WX - 1.5, -4.6)),
  "5.4/1": goI, "5.4/2": sobre(conRuta(I, pase(R.go(WZ))), cb(WZ + 1.6, -9.5)),
  "5.4/3": [con(sobre(conRuta(I, pase(R.go(WZ))), cb(WZ + 1.6, -9.5)), { nombre: "Rebasado" }), con(sobre(conRuta(I, pase(R.go(WZ))), cb(WZ + 1.6, -15.5)), { nombre: "No rebasado" })],
  "5.4/q1": sobre(goI, cb(WX + 1.6, -9.5), cb(WZ - 1.6, -15.5)), "INF-28": sobre(goI, cb(WX + 1.6, -15.5), cb(WZ - 1.6, -9.5)),
  "5.5/1": floodSin(), "5.5/2": flood(), "5.5/3": con(floodSin(), { marcas: [{ x: WZ - 1.8, y: -12, texto: "1" }, { x: 3 * S + 4.6, y: -6.4, texto: "2" }, { x: 11.6, y: 0.6, texto: "3" }] }),
  "5.5/q1": sobre(floodSin(), cb(WZ - 1.4, -12), lb(11.6, -0.4)),
  "INF-29": espejo(sobre(floodSin(), cb(WZ - 1.4, -12), lb(3 * S + 4.6, -6.4))),
  "INF-30": sobre(floodSin(), lb(3 * S + 4.6, -6.4)),
  "INF-45": floodSin(),
};

const porJugador = (m: Record<string, string>) => (b: Blanco) => (b.tipo === "jugador" ? m[b.t] ?? null : null);
const porIndice = (tipo: "trazo" | "marca" | "dibujo", l: string[]) => (b: Blanco) =>
  b.tipo === tipo ? l[b.i] ?? null : tipo === "trazo" && b.tipo === "jugador" && b.trazo !== undefined ? l[b.trazo] ?? null : null; // tocar al que corre la ruta también vale
/** Preguntas que se contestan tocando el dibujo: devuelve el texto de la opción tocada (null = no cuenta). */
export const TOQUES: Record<string, (b: Blanco) => string | null> = {
  "0.1/q1": (b) => (b.tipo === "campo" ? (b.lado === "der" ? "Zona derecha" : "Zona izquierda") : null),
  "0.2/q1": (b) => (b.tipo === "jugador" ? (b.de ? "Triángulos" : "Círculos") : null),
  "0.5/q1": porJugador({ QB: "Ficha detrás del centro", WR: "Ficha de la orilla", C: "Centro" }),
  "1.1/q1": porJugador({ G: "Primero junto al centro", T: "Último de los cinco" }),
  "1.2/q1": porJugador({ TE: "Ficha pegada al tackle", WR: "Ficha de la orilla", FB: "Ficha detrás del QB", RB: "Ficha detrás del QB" }),
  "1.5/q1": (b) => (b.tipo === "gap" ? ({ "C+": "Entre T y TE", "B+": "Entre G y T", "D+": "Por fuera del TE" } as Record<string, string>)[b.k] ?? null : null),
  "1.8/q2": porIndice("dibujo", ["I", "Wing T", "Double Wing"]),
  "2.1/q1": porIndice("marca", ["Donde empieza", "Donde dobla", "Donde termina"]),
  "2.2/q1": porIndice("trazo", ["Recta", "La que dobla"]),
  "2.3/q1": porIndice("trazo", ["Go", "Slant"]),
  "2.5/q1": porIndice("trazo", ["Flat", "Out corto"]),
  "2.6/q1": porIndice("trazo", ["Go", "Slant", "Flat", "Out corto", "Curl corto"]),
  "4.1/q1": porJugador({ CB: "Defensivo frente al receptor", S: "Defensivo al fondo", DL: "Defensivo pegado a la línea" }),
  "INF-35": porJugador({ FB: "El primero detrás del quarterback", RB: "El último de la fila", WR: "El de la orilla" }),
  "INF-38": porJugador({ DL: "Uno pegado a la línea de golpeo", LB: "Uno parado unos pasos atrás" }),
  "INF-42": porIndice("marca", ["Inicio", "Corte", "Final"]),
};
