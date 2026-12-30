/**
 * Dibujos de QB PRO ("P1/1", "P1/q1", "PRO-01"). Contenido: qb_pro.json (hilo de contenido).
 * Son 8 s por pregunta: en las preguntas solo se encienden los jugadores que hacen falta.
 * Ofensiva 0–10; defensa 11–21 (11-14 DL, 15-16 LB, 17 N, 18-19 CB, 20-21 S), salvo donde se diga.
 */
import { S, de, of, type Diagrama, type Jugador, type Trazo } from "./formaciones";
import type { Blanco, Dibujo } from "./dibujosInfantil";
import {
  D, con, mas, mueve, espejo, sinL, rango, LINEA, X, Z, SL, WY, SY, SG, R, pase, defT, balon, carrera, finta, bloq, lanza, lineas, pasos,
  OL_X, GA, GB, GD, dl, lb, cb, sf, Y5, porJug, porIdx, CB_I, CB_D, S1, S2, ofensivos, defensa, retrocede,
} from "./dibujosJuvenil";

type P = [number, number];
const sg = (x: number) => (x > 0 ? 1 : -1);
const T3 = 3 * S;

// ——— ofensiva ———
/** Personal 11 bajo el centro: 5 TE 6 QB 7 RB 8 X 9 slot izq 10 Z. */
const P11 = D([...LINEA, { t: "TE", x: T3, y: 0.3 }, of("QB", 0, 2.9), of("RB", 0, 7), of("WR", X, WY), of("WR", -SL, SY), of("WR", Z, SY)]);
/** Personal 12: 5 TE 6 QB 7 RB 8 TE izq 9 X 10 Z. */
const P12 = D([...LINEA, { t: "TE", x: T3, y: 0.3 }, of("QB", 0, 2.9), of("RB", 0, 7), { t: "TE", x: -T3, y: 0.3 }, of("WR", X, WY), of("WR", Z, SY)]);
/** Personal 21 (I): 5 TE 6 QB 7 FB 8 RB 9 X 10 Z. */
const P21 = D([...LINEA, { t: "TE", x: T3, y: 0.3 }, of("QB", 0, 2.9), of("FB", 0, 5.3), of("RB", 0, 8), of("WR", X, WY), of("WR", Z, SY)]);
/** Trips a la derecha: 5 QB 6 RB 7 X 8 de adentro 9 de en medio 10 Z. */
const TRIPS = D([...LINEA, of("QB", 0, 6), of("RB", -3.4, 6), of("WR", X, WY), of("WR", T3 + 1.5, SY), of("WR", 13, SY), of("WR", Z, WY)]);
/** Zone bluff: 5 QB 6 RB (izq) 7 X 8 ala cerrada atrás de la línea 9 slot der 10 Z. */
const BLUFF = D([...LINEA, of("QB", 0, 6), of("RB", -3.4, 6), of("WR", X, WY), { t: "TE", x: T3, y: 2 }, of("WR", SL, SY), of("WR", Z, WY)]);

// ——— defensas ———
const N425 = (cbY = -5.2, s: [P, P] = [[-8, -13], [8, -13]]): Jugador[] =>
  [dl(-2.6 * S), dl(-0.4 * S), dl(S), dl(2.6 * S), lb(-2.5, -6.4), lb(3, -6.4), de("N", -SL, -5), cb(X + 1, cbY), cb(Z - 1, cbY), sf(...s[0]), sf(...s[1])];
const C4 = N425(-7, [[-7, -12.5], [7, -12.5]]);
const LB1 = 15, LB2 = 16, NI = 17;
const DIME: Jugador[] = [dl(-2.6 * S), dl(-0.4 * S), dl(S), dl(2.6 * S), lb(0, -6.4), de("N", -SL, -5), de("D", SL, -5), cb(X + 1, -5.2), cb(Z - 1, -5.2), sf(-8, -13), sf(8, -13)];
const D43: Jugador[] = [dl(-2.5 * S), dl(-0.5 * S), dl(0.5 * S), dl(2.5 * S), lb(-7), lb(0, -6.6), lb(7), cb(X + 1, -5.2), cb(Z - 1, -5.2), sf(-8, -13), sf(8, -13)];
/** Tite: tres cerrados (centro y huecos B) y dos por fuera. */
const TITE: Jugador[] = [dl(-1.5 * S), dl(0), dl(1.5 * S), de("DL", -3.6 * S, -2.4), de("DL", 3.6 * S, -2.4), lb(-3, -6.4), lb(3, -6.4), cb(X + 1, -5.2), cb(Z - 1, -5.2), sf(-8, -13), sf(8, -13)];
/** Bear: frente al centro y a los dos guardias, y uno más por fuera de cada lado. */
const BEAR: Jugador[] = [dl(-S), dl(0), dl(S), de("DL", -2.7 * S, -2.4), de("DL", 3.7 * S, -2.4), lb(-3, -6.4), lb(3, -6.4), cb(X + 1, -4.4), cb(Z - 1, -4.4), sf(0, -15), sf(6, -8)];
const vs = (o: Diagrama, d: Jugador[], x: Partial<Diagrama> = {}) => D([...o.jugadores, ...d], x);
const soloDef = (d: Diagrama) => con(d, { apaga: [...ofensivos, ...(d.apaga ?? [])] });
const solo = (d: Diagrama, ...enc: number[]) => con(d, { apaga: rango(0, d.jugadores.length).filter((i) => !enc.includes(i)) });
const persigue = (x: number, y: number, a: P): Trazo => defT([[x, y - 0.6], a]);
const llega = (x: number, y: number, a: P = [0, 4.4]) => defT([[x, y + 0.7], [x + (a[0] - x) * 0.7, a[1] - 1.2]]);
const cae = (x: number, y: number, a: P) => defT([[x, y - 0.7], a]);

// ——— reloj ———
const tablero = (tu: number, rival: number, reloj: string, corre?: boolean, nota?: string) => ({ marcador: { tu, rival, reloj, corre, nota } });
const orilla = { x: 21.1, y: -19, w: 0.3, h: 30, color: "#fff" };
const outO: P[] = [[Z, WY], [Z, Y5], [21.3, Y5]];
const tacleo = (x: number, y: number) => de("DL", x, y);

// ——— rutas PRO ———
const stopGo = (x: number, y: number): P[] => [[x, y], [x, -6], [x - sg(x) * 0.9, -5.2], [x - sg(x) * 0.9, -17]];
const postCorner = (x: number, y: number): P[] => [[x, y], [x, -8.5], [x - sg(x) * 3, -11.5], [x + sg(x) * 3.5, -16.5]];
const protege = OL_X.map((x) => bloq([[x, 1.1], [x, 2.2]]));

// ——— duo, zona y power (bajo el centro) ———
const DUO_DEF = [dl(-1.5 * S), dl(0.5 * S), dl(2.5 * S), de("DL", -3.3 * S, -2.4), lb(-3, -6.6), lb(3, -6.6), lb(9, -5.4), cb(X + 1, -5.2), cb(Z - 1, -5.2), sf(-8, -13), sf(8, -13)];
const duoBloq = [bloq([[-2 * S, -0.9], [-1.6 * S, -1.9]]), bloq([[-S, -0.9], [-1.4 * S, -1.9]]), bloq([[0, -0.9], [0.4 * S, -1.9]]), bloq([[S, -0.9], [0.6 * S, -1.9]]),
  bloq([[2 * S, -0.9], [2.4 * S, -1.9]]), bloq([[T3, -0.6], [2.6 * S, -1.9]])];
const duo = mas(vs(P11, DUO_DEF), ...duoBloq);
const duoRB = carrera([[0, 7], [0.4, 4], [GA, -4.5]]);
const zonaLado = mas(vs(P11, DUO_DEF), ...pasos(false));
const pullG = bloq([[-S, 1.1], [-S + 0.6, 2.2], [GB - 0.6, 2.2], [GB, -1.2]]);
const power = mas(vs(P11, DUO_DEF), bloq([[-2 * S, -0.9], [-2 * S, -2]]), bloq([[0, -0.9], [-0.6 * S, -2]]), bloq([[S, -0.9], [0.6 * S, -2]]), bloq([[2 * S, -0.9], [2.4 * S, -2]]), bloq([[T3, -0.6], [2.6 * S, -2]]), pullG, carrera([[0, 7], [GB - 1, 3.6], [GB, -4]]));
const DE_DUO = 14; // el defensivo de la orilla izquierda, sin bloqueo
const qbFinge = carrera([[0, 2.9], [-3.6, 4], [-8, 4.4]]);

// ——— disfraz y coberturas ———
const DOS = vs(SG, N425(-5.2, [[-9, -14], [9, -14]]));
const UNO = mueve(mueve(DOS, S1, 0, -15), S2, 5, -8.5);
const alUno = [cae(-9, -14, [-1, -15]), cae(9, -14, [5.4, -9])];
const SEIS = vs(SG, [dl(-2.6 * S), dl(-0.4 * S), dl(S), dl(2.6 * S), de("LB", -3.2 * S, -2.6), de("LB", 3.6 * S, -2.6), de("N", -SL, -5), cb(X + 1, -5.2), cb(Z - 1, -5.2), sf(-8, -14), sf(8, -14)]);
const seisLlegan = [llega(-2.6 * S, -2.4), llega(-0.4 * S, -2.4), llega(S, -2.4), llega(2.6 * S, -2.4)];
const seisCaen = [cae(-3.2 * S, -2.6, [-11, -7.5]), cae(3.6 * S, -2.6, [12, -7.5])];
const CINCO = vs(SG, [dl(-2.6 * S), dl(-0.4 * S), dl(S), dl(2.6 * S), de("LB", 3.6 * S, -2.6), lb(-3, -6.6), de("N", -SL, -5), cb(X + 1, -5.2), cb(Z - 1, -5.2), sf(-8, -14), sf(6, -9)]);
const zonas3 = [{ x: -21.5, y: -19, w: 14.3, h: 6, color: "#38bdf8" }, { x: -7.2, y: -19, w: 14.4, h: 6, color: "#38bdf8" }, { x: 7.2, y: -19, w: 14.3, h: 6, color: "#38bdf8" }];
const buzzS = [cae(9, -14, [4.4, -8.6]), cae(-9, -14, [-0.6, -15.4])];
const buzzZona = [retrocede(X + 1, -5.2), retrocede(Z - 1, -5.2), cae(-SL, -5, [-15.5, -7.5]), cae(-2.5, -6.4, [-4.5, -9]), cae(3, -6.4, [14, -7.5])];
const rutas4 = [pase(R.go(X, WY)), pase([[-SL, SY], [-SL, -4], [-2, -6]]), pase([[SL, SY], [SL, -4], [2, -6]]), pase(R.go(Z, WY))];
const robberSig = [persigue(X + 1, -5.2, [X + 1, -13]), persigue(-SL, -5, [-3.2, -6.4]), persigue(3, -6.4, [3.6, -6.6]), persigue(Z - 1, -5.2, [Z - 1, -13])];
const buzz = mas(DOS, ...buzzS, ...buzzZona);
const buzzDes = con(mueve(mueve(mueve(mueve(DOS, S2, 4.4, -8.6), S1, -0.6, -15.4), CB_I, X + 1, -14), CB_D, Z - 1, -14), { zonas: zonas3 });

// ——— match ———
const M4 = vs(SG, C4);
const sigueGo = mas(M4, pase(R.go(Z, WY)), persigue(Z - 1, -7, [Z - 0.6, -15.4]));
const cortaIn = (x: number): P[] => [[x, WY], [x, Y5], [x - sg(x) * 6, Y5]];
const sueltaCorta = mas(M4, pase(cortaIn(X)), cae(X + 1, -7, [X + 1.6, -12]));

// ——— zone blitz ———
const ZB = vs(SG, N425(-6.5, [[-8, -14], [8, -14]]));
const zbLlegan = [llega(-0.4 * S, -2.4), llega(S, -2.4), llega(2.6 * S, -2.4), llega(-2.5, -6.4), llega(3, -6.4)];
const zbCaeIzq = cae(-2.6 * S, -2.4, [-10.5, -6.2]);
const zbCaeDer = defT([[2.6 * S, -3.1], [10.5, -6.2]]);
const zbLleganD = [llega(-2.6 * S, -2.4), llega(-0.4 * S, -2.4), llega(S, -2.4), llega(-2.5, -6.4), llega(3, -6.4)];
const DL_IZQ = 11, DL_DER = 14;

// ——— zone bluff ———
const bluffPasos = pasos(false, false);
const bluffTE = pase([[T3, 2], [0, 2.6], [-2.6 * S, 1.2], [-3.6 * S, -3]]);
const rbZR = carrera([[-3.4, 6], [-0.5, 4.8], [2.2, 1.8], [3.2, -3]]);
const C4B = C4.map((j, i) => (i === 6 ? { ...j, x: -12.6, y: -8.6 } : j));
const bluff = mas(vs(BLUFF, C4B), ...bluffPasos, bluffTE, rbZR);
const cierra = defT([[-2.6 * S - 0.4, -1.4], [-2.4, 4.6]]);
const yaPaso = (d: Diagrama) => mueve(d, 8, -9.8, -3.8);

// ——— levels, dagger, sail ———
const lvCorta: P[] = [[SL, SY], [SL, Y5], [3, Y5]];
const lvDig = R.dig(Z, WY);
const LV = (lbY = -8.6) => mueve(vs(SG, C4), LB2, 9, lbY);
const levels = mas(LV(), pase(lvCorta), pase(lvDig));
const lvSube = defT([[9, -9.3], [8, -6.8]]), lvAtras = defT([[9, -9.3], [9.4, -11.8]]);
const dgVert: P[] = [[SL, SY], [SL - 0.6, -17]], dgDig = R.dig(Z, WY), dgRB: P[] = [[3.4, 6], [6.4, 3.6], [6.4, -1.2]];
const dagger = mas(vs(SG, C4), pase(dgVert), pase(dgDig), pase(dgRB), persigue(7, -12.5, [SL - 1.4, -16.6]));
const lbsCortos = [defT([[-2.5, -7], [-1.6, -5.6]]), defT([[3, -7], [3.6, -5.6]])];
const lbsAtras = [defT([[-2.5, -7], [3, -11.6]]), defT([[3, -7], [7.6, -11.6]])];
const sVert: P[] = [[Z, WY], [Z + 1, -17]], sCorner: P[] = [[13, SY], [13, -8.5], [16.4, -11.8]], sFlat: P[] = [[T3 + 1.5, SY], [T3 + 1.5, -1], [16, -2.4]];
const SAIL = (vert: boolean, corner: boolean, flat: boolean) => D([...TRIPS.jugadores, ...[cb(Z + 0.2, vert ? -15.6 : -9.5), sf(corner ? 15.6 : 7, corner ? -10.6 : -14), lb(flat ? 15 : 7, flat ? -2.2 : -6.6)]],
  { trazos: [pase(sVert), pase(sCorner), pase(sFlat)] });

// ——— boot flood ———
const BOOT_O = D([...LINEA, { t: "TE", x: T3, y: 0.3 }, of("QB", 0, 2.9), of("RB", 0, 7), of("WR", X, WY), of("WR", 12.5, SY), of("WR", Z, WY)]);
const bLarga = R.go(Z, WY), bMedia: P[] = [[12.5, SY], [SL, -8.5], [19, -9]], bCorta: P[] = [[T3, 0.3], [T3 + 1, -3.6], [15, -4]];
const bootLado = [...OL_X.map((x) => bloq([[x - 0.5, -0.8], [x - 1.9, -2]])), finta([[0, 7], [-3, 6.4], [-GD, 3]]), carrera([[0, 2.9], [3, 5], [8.4, 5.2]])];
const bootQB = (d: Diagrama) => mueve(d, 6, 9, 5.2, { balon: true });
const BOOT = (larga: boolean, media: boolean, corta: boolean) => mas(D([...BOOT_O.jugadores, cb(Z + 0.8, larga ? -15.6 : -9), sf(media ? 18.6 : 6, media ? -7.4 : -14), lb(corta ? 15.6 : 5, corta ? -2.6 : -6.6)]),
  pase(bLarga), pase(bMedia), pase(bCorta), ...bootLado);
const bootFin = (d: Diagrama) => bootQB(con(d, { trazos: d.trazos!.slice(0, 3) }));

// ——— spider 2 Y banana (personal 21) ———
const fbFlat: P[] = [[0, 5.3], [3, 4], [T3 + 3, 0.8], [14, -2.4]], teCorner: P[] = [[T3, 0.3], [T3, -8], [14.5, -13.4]];
const fintaRB = finta([[0, 8], [-2, 5.6], [-GB, 2.6]]);
const SPIDER = (fbLibre: boolean, teLibre: boolean, sigueFB = false) => mas(D([...P21.jugadores, lb(fbLibre ? 4 : 13.6, fbLibre ? -6.6 : -2.6), sf(teLibre ? 2 : 14.6, teLibre ? -14 : -12.2), cb(Z - 1, -10)]),
  pase(fbFlat), pase(teCorner), fintaRB, ...(sigueFB ? [defT([[4, -7.2], [13, -3.2]])] : []));

// ——— deep cross ———
const DC_O = D([...LINEA, { t: "TE", x: T3, y: 0.3 }, of("QB", 0, 2.9), of("RB", 0, 7), of("WR", X, WY), of("WR", -SL, SY), of("WR", Z, WY)]);
const dcCruce: P[] = [[X, WY], [X, -5], [14, -11.4]], dcCorta: P[] = [[T3, 0.3], [T3, -3.6], [T3 + 5, -4.2]], dcProf = R.go(Z, WY);
const DC = mas(D([...DC_O.jugadores, lb(-3, -6.6), lb(3, -6.6), sf(0, -15.5)]), pase(dcCruce), pase(dcCorta), pase(dcProf), finta([[0, 2.9], [-1.4, 5.4]]));
const dcSuben = [defT([[-3, -7.2], [-2.2, -3.6]]), defT([[3, -7.2], [2.2, -3.6]])];
const dcAtras = [defT([[-3, -7.2], [3, -11]]), defT([[3, -7.2], [9, -10.8]])];
const DC_LB = [11, 12];

// ——— yankee, mills, scissors ———
const yPost = R.post(X, WY), yCruce: P[] = [[Z, WY], [Z, -6], [-4, -14.6]];
const YK = mas(D([...DC_O.jugadores, sf(0, -15)]), pase(yPost), pase(yCruce), finta([[0, 2.9], [-1.4, 5.4]]));
const mPost = R.post(Z, WY), mDig = R.dig(SL, SY);
const MILLS = mas(D([...SG.jugadores, sf(6.4, -16.4), cb(Z - 1, -7), lb(4, -6.6)]), pase(mPost), pase(mDig));
const scPost = R.post(Z, WY), scCorner = R.corner(SL, SY);
const SCIS = mas(D([...SG.jugadores, sf(7, -12.5), cb(Z - 1, -7), lb(4, -6.6)]), pase(scPost), pase(scCorner));
const S_SOLO = 11; // en mills y scissors, el safety es el 11

export const DIBUJOS_P: Record<string, Dibujo> = {
  // ——— Reloj ———
  "P1/1": con(vs(SG, C4), tablero(21, 17, "1:40")),
  "P1/2": con(vs(SG, C4), tablero(17, 20, "0:40")),
  "P1/3": con(mas(SG, pase(outO)), { ...tablero(17, 20, "0:31", false), zonas: [orilla] }),
  "P1/4": con(mas(D([...SG.jugadores, tacleo(1, -12)]), pase(R.dig(Z, WY)), defT([[1, -11.4], [7, -12.2]])), tablero(17, 20, "0:27", true)),
  "P1/5": con(mas(D([...P11.jugadores, tacleo(4, -5.4)]), carrera([[0, 7], [2.4, 3.2], [4, -4]])), tablero(24, 20, "0:52", true)),
  "P1/q1": sinL(con(mas(SG, pase(outO), pase(R.dig(X, WY))), { ...tablero(17, 20, "0:30", undefined, "Sin tiempos fuera"), zonas: [orilla] })),
  "P1/q2": sinL(con(mas(P11, carrera([[0, 7], [10, 5], [19.6, 2], [19.8, -6]])), { ...tablero(24, 20, "0:50"), zonas: [orilla] })),
  "PRO-01": sinL(con(mas(D([...SG.jugadores, tacleo(1, -12)]), pase(R.dig(Z, WY)), defT([[1, -11.4], [7, -12.2]])), tablero(18, 20, "0:45"))),
  "PRO-02": sinL(con(SG, tablero(27, 21, "1:00", undefined, "Primer down"))),
  "PRO-03": sinL(con(vs(SG, C4), tablero(20, 20, "0:04", undefined, "Un tiempo fuera · balón en la 15 del rival"))),
  // ——— Personal y frentes ———
  "P2/1": con(P11, { foco: ["RB"], marcas: [{ x: 4, y: 7, texto: "1_" }] }),
  "P2/2": con(P11, { foco: ["RB", "TE"], marcas: [{ x: 4, y: 7, texto: "1" }, { x: T3, y: -2.6, texto: "1" }] }),
  "P2/3": [con(P12, { nombre: "Personal 12" }), con(P21, { nombre: "Personal 21" })],
  "P2/4": con(P11, { marcas: [{ x: 4, y: 7, texto: "1" }, { x: T3, y: -2.6, texto: "1" }, { x: -13.5, y: -2.6, texto: "3" }, { x: 0, y: -5, texto: "1 + 1 + 3 = 5" }] }),
  "P2/5": mas(D([...P12.jugadores, dl(-2.5 * S), dl(-0.5 * S), dl(0.5 * S), dl(2.5 * S), lb(-3, -6.4), lb(4, -6.4), de("LB", -16, -9), cb(X + 1, -5.2), cb(Z - 1, -5.2), sf(0, -15)]), defT([[-16, -9.6], [-9, -6.4]])),
  "P2/q1": sinL(P12),
  "P2/q2": [con(sinL(P11), { nombre: "Personal 11" }), con(sinL(P21), { nombre: "Personal 21" })],
  "PRO-04": sinL(P11), "PRO-05": sinL(P21),
  "PRO-06": [con(sinL(P11), { nombre: "Personal 11" }), con(sinL(P12), { nombre: "Personal 12" }), con(sinL(P21), { nombre: "Personal 21" })],
  "P3/1": con(vs(SG, DIME), { marcas: [{ x: -14.5, y: -1.8, texto: "4" }, { x: 2.2, y: -8.4, texto: "1" }, { x: 0, y: -15.5, texto: "6" }] }),
  "P3/2": con(vs(P11, DIME), { zonas: [{ x: -9.4, y: -8.2, w: 18.8, h: 6.6, color: "#38bdf8" }] }),
  "P3/3": mas(vs(P11, TITE), carrera([[0, 7], [6, 5.4], [GD + 2.6, 1.6], [GD + 3.4, -4]])),
  "P3/4": con(vs(P11, BEAR), { foco: ["DL", "G", "C"] }),
  "P3/5": con(vs(P11, BEAR), { zonas: [{ x: -21.5, y: -19, w: 43, h: 6.5, color: "#38bdf8" }] }),
  "P3/q1": sinL(vs(SG, DIME)),
  "P3/q2": sinL(vs(P11, BEAR)),
  "PRO-07": [con(sinL(vs(SG, N425())), { nombre: "4-2-5" }), con(sinL(vs(SG, DIME)), { nombre: "4-1-6" })],
  "PRO-08": sinL(vs(P11, TITE)),
  "PRO-09": [con(sinL(vs(P11, BEAR)), { nombre: "Bear" }), con(sinL(vs(P11, D43)), { nombre: "4-3" })],
  // ——— Rutas y carreras ———
  "P4/1": con(mas(SG, pase(stopGo(Z, WY))), { marcas: [{ x: Z, y: -6.4 }] }),
  "P4/2": mas(D([...SG.jugadores, cb(Z - 1.4, -10.4)]), pase(stopGo(Z, WY)), defT([[Z - 1.4, -9.8], [Z - 1.6, -5.4]])),
  "P4/3": mas(D([...SG.jugadores, sf(5, -13)]), pase(postCorner(SL, SY)), defT([[5, -13.6], [2, -14]])),
  "P4/4": mas(SG, ...protege, pase(stopGo(Z, WY))),
  "P4/5": mas(D([...SG.jugadores, cb(Z - 1.2, -4.4)]), pase(stopGo(Z, WY)), lanza([0, 6], [[Z - 0.9, -16]])),
  "P4/q1": sinL(mas(SG, pase(stopGo(Z, WY)))),
  "P4/q2": sinL(mas(D([...SG.jugadores, cb(Z - 1.6, -4.8)]), pase(stopGo(Z, WY)), defT([[Z - 1.6, -10.6], [Z - 1.6, -5.8]]))),
  "PRO-10": sinL(mas(SG, pase(postCorner(SL, SY)))),
  "PRO-11": sinL(mas(SG, pase(R.go(X, WY)), pase(stopGo(Z, WY)))),
  "PRO-12": sinL(mas(D([...SG.jugadores, cb(Z - 1, -12.4)]), pase(stopGo(Z, WY)))),
  "P5/1": duo,
  "P5/2": [con(zonaLado, { nombre: "Inside zone" }), con(duo, { nombre: "Duo" })],
  "P5/3": mas(duo, duoRB),
  "P5/4": mueve(mas(mueve(duo, 7, 1.8, -4.4, { balon: true }), qbFinge), DE_DUO, -3.3 * S, -2.4, { lee: true }),
  "P5/q1": [con(sinL(zonaLado), { nombre: "Inside zone" }), con(sinL(duo), { nombre: "Duo" })],
  "PRO-13": sinL(mas(duo, duoRB)),
  "PRO-14": [con(sinL(mas(duo, duoRB)), { nombre: "Duo" }), con(sinL(power), { nombre: "Power" })],
  "PRO-15": sinL(mas(mueve(duo, 7, 1.8, -4.4, { balon: true }), qbFinge, defT([[-3.3 * S, -1.8], [-3.6 * S, 1]]))),
  // ——— Coberturas ———
  "P6/1": con(soloDef(DOS), { foco: ["S"] }),
  "P6/2": [con(soloDef(DOS), { nombre: "Antes" }), con(soloDef(UNO), { nombre: "Después" })],
  "P6/3": mas(SEIS, ...seisLlegan, ...seisCaen),
  "P6/4": [con(soloDef(DOS), { nombre: "Antes", apaga: rango(0, 22) }), con(soloDef(mas(UNO)), { nombre: "Después" })],
  "P6/q1": [con(sinL(soloDef(DOS)), { nombre: "Antes" }), con(sinL(soloDef(mas(DOS, ...alUno))), { nombre: "Después" })],
  "P6/q2": sinL(mas(SEIS, ...seisLlegan, ...seisCaen)),
  "PRO-16": [con(sinL(soloDef(UNO)), { nombre: "Antes" }), con(sinL(soloDef(mas(UNO, cae(0, -15, [-8.4, -14]), cae(5, -8.5, [8.4, -13.6])))), { nombre: "Después" })],
  "PRO-17": [con(sinL(soloDef(DOS)), { nombre: "Antes" }), con(sinL(soloDef(DOS)), { nombre: "Después" })],
  "PRO-18": sinL(mas(CINCO, llega(-2.6 * S, -2.4), llega(-0.4 * S, -2.4), llega(S, -2.4), llega(2.6 * S, -2.4), cae(3.6 * S, -2.6, [12, -7.5]), llega(6, -9, [1.4, 4.4]))),
  "P7/1": con(soloDef(DOS), { foco: ["S", "CB"] }),
  "P7/2": con(mas(DOS, ...buzzS), { apaga: [...ofensivos, ...defensa.filter((i) => i !== S1 && i !== S2)] }),
  "P7/3": soloDef(buzzDes),
  "P7/4": [con(soloDef(mas(DOS, ...buzzS, ...buzzZona)), { nombre: "Cover 3 Buzz" }), con(soloDef(mas(DOS, ...buzzS, ...robberSig)), { nombre: "Cover 1 robber" })],
  "P7/5": con(mas(buzzDes, cae(3, -6.4, [15, -7.2])), { zonas: [{ x: 13, y: -6, w: 8.5, h: 4.4, color: "#ffd84a" }], apaga: [...ofensivos, ...defensa.filter((i) => i !== LB2)] }),
  "P7/q1": sinL(soloDef(buzz)),
  "PRO-19": sinL(con(mas(DOS, ...buzzS), { apaga: [...ofensivos, ...defensa.filter((i) => i !== S1 && i !== S2)] })),
  "PRO-20": [con(sinL(mas(DOS, ...rutas4, ...buzzS, ...buzzZona)), { nombre: "Cover 3 Buzz" }), con(sinL(mas(DOS, ...rutas4, ...buzzS, ...robberSig)), { nombre: "Cover 1 robber" })],
  "PRO-21": con(sinL(soloDef(buzzDes)), { zonas: zonas3, marcas: [{ x: 19, y: -4 }, { x: 18, y: -15.4 }] }),
  "P8/1": con(M4, { foco: ["CB"] }),
  "P8/2": sigueGo, "P8/3": mas(M4, pase(cortaIn(Z)), cae(Z - 1, -7, [Z - 1.6, -12])),
  "P8/4": mas(M4, pase([[X, WY], [X, -9], [-6, -13]]), pase([[-SL, SY], [-SL, -6], [-19, -12]]), persigue(X + 1, -7, [-9, -12]), persigue(-SL, -5, [-15, -9])),
  "P8/q1": sinL(mas(M4, pase(R.go(Z, WY)), pase(cortaIn(X)), persigue(Z - 1, -7, [Z - 0.6, -15.4]), cae(X + 1, -7, [X + 1.6, -12]))),
  "PRO-22": sinL(solo(sigueGo, 10, CB_D)),
  "PRO-23": sinL(solo(sueltaCorta, 7, CB_I)),
  "PRO-24": sinL(mas(M4, pase(R.go(X, WY)), pase([[-SL, SY], [-SL - 0.4, -17]]), pase([[SL, SY], [SL, -8], [17, -14]]), pase([[Z, WY], [Z, -6], [8, -13]]))),
  "P9/1": mas(ZB, ...zbLlegan, llega(-2.6 * S, -2.4)),
  "P9/2": mas(con(ZB, { apaga: defensa.filter((i) => i !== DL_IZQ) }), zbCaeIzq),
  "P9/3": mas(con(ZB, { apaga: defensa.filter((i) => i !== DL_IZQ) }), pase(R.slant(X, WY)), zbCaeIzq),
  "P9/4": mas(con(ZB, { apaga: defensa.filter((i) => i !== DL_IZQ) }), zbCaeIzq, finta([[0, 4.8], [-9.6, -5.4]])),
  "P9/q1": sinL(mas(ZB, ...zbLlegan, zbCaeIzq)),
  "P9/q2": sinL(mas(ZB, pase(R.slant(X, WY)), pase(R.slant(Z, WY)), zbCaeIzq, ...zbLlegan)),
  "PRO-25": sinL(mas(mueve(mueve(ZB, CB_I, X + 1, -13), CB_D, Z - 1, -13), ...zbLlegan, zbCaeIzq, cae(8, -14, [1, -15.4]))),
  "PRO-26": sinL(mas(con(ZB, { apaga: defensa.filter((i) => i !== DL_DER) }), pase(R.slant(Z, WY)), zbCaeDer)),
  "PRO-27": sinL(mas(ZB, pase(R.flat(-SL, SY)), pase(R.flat(SL, SY)), zbCaeDer, ...zbLleganD)),
  // ——— Playbook ———
  "P10/1": bluff,
  "P10/2": con(bluff, { foco: ["TE", "DL"] }),
  "P10/3": mas(yaPaso(con(bluff, { trazos: bluff.trazos!.slice(0, 5) })), cierra, carrera([[0, 6], [-4.5, 4.8], [-3.4 * S, 0.6], [-3.8 * S, -4]])),
  "P10/4": mueve(yaPaso(mas(con(bluff, { trazos: bluff.trazos!.slice(0, 5) }), rbZR)), 11, -2.6 * S, -2.4, { lee: true }),
  "P10/q1": sinL(mas(yaPaso(mas(vs(BLUFF, C4B), ...bluffPasos)), cierra)),
  "PRO-28": sinL(mueve(yaPaso(mas(vs(BLUFF, C4B), ...bluffPasos)), 11, -2.6 * S, -2.4, { lee: true })),
  "PRO-29": sinL(mas(vs(BLUFF, C4B), ...bluffPasos, bluffTE)),
  "P11/1": con(mas(SG, pase(lvCorta), pase(lvDig)), lineas(5, 12)),
  "P11/2": con(levels, { foco: ["LB"] }),
  "P11/3": mas(levels, lvSube, lanza([0, 6], lvDig)),
  "P11/4": mas(levels, lvAtras, lanza([0, 6], lvCorta)),
  "P11/q1": sinL(solo(mas(levels, lvSube), 8, 9, 10, LB2)),
  "PRO-30": sinL(espejo(solo(mas(levels, lvAtras), 8, 9, 10, LB2))),
  "PRO-31": sinL(solo(mas(levels, lvSube), 8, 9, 10, LB2)),
  "P12/1": con(mas(vs(SG, C4), pase(dgVert), persigue(7, -12.5, [SL - 1.4, -16.6])), { foco: ["WR", "S"] }),
  "P12/2": mas(vs(SG, C4), pase(dgVert), pase(dgDig)),
  "P12/3": mas(dagger, ...lbsCortos, lanza([0, 6], dgDig)),
  "P12/4": mas(dagger, ...lbsAtras, lanza([0, 6], dgRB)),
  "P12/q1": sinL(mueve(mas(dagger, ...lbsCortos), S2, SL - 1.4, -16)),
  "P12/q2": sinL(mas(dagger, ...lbsAtras)),
  "PRO-32": sinL(espejo(mueve(mas(dagger, ...lbsCortos), S2, SL - 1.4, -16))),
  "PRO-33": sinL(con(mas(vs(SG, C4), pase(dgVert), persigue(7, -12.5, [SL - 1.4, -16.6])), { apaga: [...rango(0, 9), 10, ...defensa.filter((i) => i !== S2)] })),
  "P13/1": mas(TRIPS, pase(sVert), pase(sCorner), pase(sFlat)),
  "P13/2": con(SAIL(true, false, false), { apaga: [12, 13] }),
  "P13/3": mas(SAIL(true, false, false), lanza([0, 6], sCorner)),
  "P13/4": mas(SAIL(true, true, false), lanza([0, 6], sFlat)),
  "P13/q1": sinL(SAIL(true, true, false)),
  "PRO-34": sinL(espejo(mueve(SAIL(true, false, false), 13, 5, -7))),
  "PRO-35": sinL(espejo(SAIL(true, true, false))),
  "P14/1": bootQB(mas(BOOT_O, ...bootLado)),
  "P14/2": mas(BOOT_O, pase(bLarga), pase(bMedia), pase(bCorta)),
  "P14/3": mas(bootQB(BOOT(true, false, true)), finta([[9.4, 4.4], [18, -8.4]])),
  "P14/4": mas(bootQB(BOOT(true, true, false)), carrera([[9, 5.2], [12, 1], [12.6, -4]])),
  "P14/q1": sinL(bootFin(BOOT(true, false, true))),
  "P14/q2": sinL(mas(bootFin(BOOT(true, true, true)), { tipo: "carrera", p: [[9, 5.2], [10, 1.6], [10.4, -3]] } as Trazo)),
  "PRO-36": sinL(espejo(bootFin(BOOT(true, true, false)))),
  "P15/1": mas(P21, fintaRB),
  "P15/2": mas(P21, fintaRB, pase(fbFlat)),
  "P15/3": mas(SPIDER(true, false), lanza([0, 2.9], fbFlat)),
  "P15/4": mas(SPIDER(false, true), lanza([0, 2.9], teCorner)),
  "P15/q1": sinL(SPIDER(false, true)),
  "PRO-37": sinL(SPIDER(true, false)),
  "PRO-38": sinL(espejo(SPIDER(true, true, true))),
  "P16/1": mas(D([...DC_O.jugadores, lb(-3, -6.6), lb(3, -6.6)]), finta([[0, 2.9], [-1.4, 5.4]]), ...dcSuben),
  "P16/2": mas(DC, ...dcSuben),
  "P16/3": mas(DC, ...dcSuben, lanza([0, 2.9], dcCruce)),
  "P16/4": mas(DC, ...dcAtras, lanza([0, 2.9], dcCorta)),
  "P16/q1": sinL(mas(DC, ...dcSuben)),
  "PRO-39": sinL(mueve(mueve(mas(DC, ...dcAtras), DC_LB[0], -3, -7.2), DC_LB[1], 3, -7.2)),
  "PRO-40": sinL(mas(D([...DC_O.jugadores, lb(-3, -6.6), lb(3, -6.6)]), finta([[0, 2.9], [-1.4, 5.4]]), ...dcSuben)),
  "P17/1": YK,
  "P17/2": con(YK, { foco: ["S"] }),
  "P17/3": con(YK, { foco: ["S"], apaga: [12, 13] }),
  "P17/4": mas(YK, defT([[0, -15.6], [-6.6, -16.6]]), lanza([0, 2.9], yCruce)),
  "P17/q1": sinL(mas(YK, defT([[0, -15.6], [-6.6, -16.6]]))),
  "PRO-41": sinL(mas(YK, defT([[0.8, -14.8], [5, -12.2]]))),
  "P18/1": mas(SG, pase(mPost), pase(mDig)),
  "P18/2": con(MILLS, { foco: ["S"] }),
  "P18/3": mas(MILLS, defT([[6.4, -15.8], [5, -13.4]]), lanza([0, 6], mPost)),
  "P18/4": mas(MILLS, lanza([0, 6], mDig)),
  "P18/q1": sinL(mas(MILLS, defT([[6.4, -15.8], [5, -13.4]]))),
  "PRO-42": sinL(espejo(mueve(MILLS, S_SOLO, 10, -16.4))),
  "PRO-43": sinL(mueve(mas(MILLS, defT([[6.4, -15.8], [5, -13.4]])), 12, Z - 2.6, -9)),
  "P19/1": mas(SG, pase(scPost), pase(scCorner)),
  "P19/2": mueve(con(SCIS, { foco: ["S"] }), S_SOLO, 7, -12.5, { lee: true }),
  "P19/3": mas(SCIS, defT([[7, -13.1], [12.6, -14.6]]), lanza([0, 6], scPost)),
  "P19/4": mas(SCIS, lanza([0, 6], scCorner)),
  "P19/q1": sinL(mas(SCIS, defT([[7, -13.1], [12.6, -14.6]]))),
  "PRO-44": sinL(mueve(SCIS, S_SOLO, 9, -15.2)),
  "PRO-45": sinL(mas(SG, pase(scPost), pase(scCorner))),
};

const porJugTr = (m: Record<number, string>, tr: (string | null)[]) => (b: Blanco) => porJug(m)(b) ?? porIdx("trazo", tr)(b);
export const TOQUES_P: Record<string, (b: Blanco) => string | null> = {
  "P1/q1": porIdx("trazo", ["La de la orilla", "La del centro"]),
  "P2/q2": porIdx("dibujo", ["Un corredor", "Dos corredores"]),
  "PRO-06": porIdx("dibujo", ["Tres receptores", "Dos alas cerradas", "Dos corredores"]),
  "PRO-07": porIdx("dibujo", ["Cinco atrás", "Seis atrás"]),
  "PRO-09": porIdx("dibujo", ["Tapados el centro y los dos guardias", "Uno de los guardias sin nadie enfrente"]),
  "PRO-11": porIdx("trazo", ["La recta", "La que finge detenerse"]),
  "P5/q1": porIdx("dibujo", ["Paso de lado", "En parejas al frente"]),
  "PRO-14": porIdx("dibujo", ["Todos empujan al frente", "Uno cruza por detrás"]),
  "P9/q1": porJug({ [DL_IZQ]: "El de la línea que retrocede", 12: "Uno de los que llegan", 13: "Uno de los que llegan", 14: "Uno de los que llegan", [LB1]: "Uno de los que llegan", [LB2]: "Uno de los que llegan" }),
  "P9/q2": porIdx("trazo", ["Izquierda", "Derecha"]),
  "PRO-19": porJug({ [S2]: "El que va al centro corto", [S1]: "El que va al fondo" }),
  "PRO-20": porIdx("dibujo", ["Los demás cuidan su lugar", "Los demás siguen receptores"]),
  "PRO-21": porIdx("marca", ["Corto, en la orilla", "Profundo"]),
  "PRO-24": porIdx("trazo", ["Las rectas", "Las rectas", "Las que se cruzan", "Las que se cruzan"]),
  "PRO-27": porIdx("trazo", ["Izquierda", "Derecha"]),
  "P10/q1": porJug({ 5: "Quarterback", 6: "Corredor" }), "PRO-28": porJug({ 5: "Quarterback", 6: "Corredor" }),
  "PRO-29": porJug({ 11: "El último de la línea" }, (j) => (j.de ? "Otro defensivo" : null)),
  "P11/q1": porIdx("trazo", ["La corta", "Dig"]), "PRO-30": porIdx("trazo", ["La corta", "Dig"]), "PRO-31": porIdx("trazo", ["La corta", "Dig"]),
  "P12/q1": porIdx("trazo", [null, "El de la dig", "Corredor"]), "P12/q2": porIdx("trazo", [null, "El de la dig", "Corredor"]), "PRO-32": porIdx("trazo", [null, "El de la dig", "Corredor"]),
  "P13/q1": porIdx("trazo", ["Vertical", "Corner", "Flat"]), "PRO-34": porIdx("trazo", ["Vertical", "Corner", "Flat"]), "PRO-35": porIdx("trazo", ["Vertical", "Corner", "Flat"]),
  "P14/q1": porIdx("trazo", ["La larga", "La media", "La corta"]), "PRO-36": porIdx("trazo", ["La larga", "La media", "La corta"]),
  "P15/q1": porJugTr({ 7: "Fullback", 5: "Ala cerrada" }, ["Fullback", "Ala cerrada"]),
  "PRO-37": porJugTr({ 7: "Fullback", 5: "Ala cerrada" }, ["Fullback", "Ala cerrada"]),
  "PRO-38": porJugTr({ 7: "Fullback", 5: "Ala cerrada" }, ["Fullback", "Ala cerrada"]),
  "P16/q1": porIdx("trazo", ["El cruce", "La corta", "La profunda"]), "PRO-39": porIdx("trazo", ["El cruce", "La corta", "La profunda"]),
  "P17/q1": porIdx("trazo", ["El que viene de la izquierda", "El que viene de la derecha"]), "PRO-41": porIdx("trazo", ["El que viene de la izquierda", "El que viene de la derecha"]),
  "P18/q1": porIdx("trazo", ["Post", "Dig"]), "PRO-42": porIdx("trazo", ["Post", "Dig"]), "PRO-43": porIdx("trazo", ["Post", "Dig"]),
  "P19/q1": porIdx("trazo", ["Post", "Corner"]), "PRO-44": porIdx("trazo", ["Post", "Corner"]),
};
void balon; void GB; void CB_I; void retrocede; void NI;
