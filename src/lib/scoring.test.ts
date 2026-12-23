import { describe, expect, it } from "vitest";
import { aplicaBench, divisionPorPeso, edadEnFecha, puntuarPrueba, resumirEvaluacion, textoAPulgadas, type CodigoPrueba, type ResultadoPrueba } from "./scoring";

const fake = (codigo: CodigoPrueba, porcentaje: number, extra: Partial<ResultadoPrueba> = {}): ResultadoPrueba => ({
  codigo, nr: false, faltante: false, mejor: 1, porcentaje, nivel: "Normal", estandarSuperado: false, ...extra,
});

describe("Bench Press", () => {
  it("ejemplo del maestro (Epley): RB de 176 lb levanta 155 lb 12 veces = 41.1%", () => {
    const r = puntuarPrueba({ codigo: "BENCH_PRESS", bench: [{ carga: 155, reps: 12 }, { carga: "F", reps: null }] }, 23, 176);
    expect(r.division).toBe("III");
    expect(r.cargaRef).toBe(165);
    expect(r.mejor).toBeCloseTo(9.45, 2);
    expect(r.porcentaje).toBeCloseTo(41.11, 1);
  });
  it("Epley: con la carga exacta de la división da las mismas repeticiones; subir el peso se premia", () => {
    expect(puntuarPrueba({ codigo: "BENCH_PRESS", bench: [{ carga: 165, reps: 15 }] }, 23, 180).mejor).toBeCloseTo(15, 2);
    expect(puntuarPrueba({ codigo: "BENCH_PRESS", bench: [{ carga: 225, reps: 2 }] }, 23, 180).mejor).toBeCloseTo(13.64, 2);
    const i = (carga: number, reps: number) => puntuarPrueba({ codigo: "BENCH_PRESS", bench: [{ carga, reps }] }, 23, 230).mejor!;
    expect(i(225, 8)).toBeGreaterThan(i(201, 10));
  });
  it("un intento con menos de la carga mínima de la división no cuenta", () => {
    // División I (más de 216 lb): carga mínima 201 lb.
    const ligero = puntuarPrueba({ codigo: "BENCH_PRESS", bench: [{ carga: 100, reps: 30 }, { carga: 225, reps: 8 }] }, 23, 230);
    expect(ligero.cargaMejor).toBe(225);
    expect(ligero.repsMejor).toBe(8);
    const soloLigero = puntuarPrueba({ codigo: "BENCH_PRESS", bench: [{ carga: 100, reps: 30 }] }, 23, 230);
    expect(soloLigero.porcentaje).toBe(0);
  });
  it("peso justo en el límite va a la división más ligera", () => {
    expect(divisionPorPeso(216).division).toBe("II");
    expect(divisionPorPeso(216.01).division).toBe("I");
    expect(divisionPorPeso(121).division).toBe("VI");
    expect(divisionPorPeso(45).division).toBe("VI");
  });
});

describe("pruebas de tiempo y distancia", () => {
  it("tiempo: 100 × estándar ÷ resultado, con tope 100", () => {
    const r = puntuarPrueba({ codigo: "40Y_DASH", intentos: [5.1, 4.9] }, 4.53);
    expect(r.mejor).toBe(4.9);
    expect(r.porcentaje).toBeCloseTo(92.45, 2);
    const rapido = puntuarPrueba({ codigo: "40Y_DASH", intentos: [4.4] }, 4.53);
    expect(rapido.porcentaje).toBe(100);
    expect(rapido.estandarSuperado).toBe(true);
  });
  it("distancia: 100 × resultado ÷ estándar; F no cuenta", () => {
    const r = puntuarPrueba({ codigo: "BROAD_JUMP", intentos: ["F", 100] }, 124);
    expect(r.porcentaje).toBeCloseTo(80.65, 2);
    expect(r.nivel).toBe("Excelente");
  });
  it("NR y faltante", () => {
    expect(puntuarPrueba({ codigo: "VERTICAL_JUMP", intentos: ["NR"] }, 38).nr).toBe(true);
    expect(puntuarPrueba({ codigo: "VERTICAL_JUMP", intentos: ["F", "F"] }, 38).faltante).toBe(true);
  });
});

describe("puntuación acumulada y estrellas", () => {
  const codigos: CodigoPrueba[] = ["10Y_SPLIT", "40Y_DASH", "20Y_SHUTTLE", "3CONE_DRILL", "VERTICAL_JUMP", "BROAD_JUMP", "BENCH_PRESS"];
  it("ejemplo del maestro: 85,80,78,72,75,70,65 = 75.0, 4 estrellas", () => {
    const ps = [85, 80, 78, 72, 75, 70, 65].map((p, i) => fake(codigos[i], p));
    const r = resumirEvaluacion(ps);
    expect(r.puntuacion).toBe(75);
    expect(r.estrellas).toBe(4);
  });
  it("ejemplo del maestro: con NR en lugar del 65 = 65.71, 3 estrellas", () => {
    const ps = [85, 80, 78, 72, 75, 70].map((p, i) => fake(codigos[i], p));
    ps.push(fake("BROAD_JUMP", 0, { nr: true, nivel: "NR" }));
    ps[5] = fake("BENCH_PRESS", 70);
    const r = resumirEvaluacion(ps);
    expect(r.puntuacion).toBeCloseTo(65.71, 2);
    expect(r.estrellas).toBe(3);
  });
  it("sin Bench se divide entre 6 y máximo 4 estrellas", () => {
    const ps = codigos.slice(0, 6).map((c) => fake(c, 95));
    ps.push(fake("BENCH_PRESS", 0, { nr: true, nivel: "NR" }));
    const r = resumirEvaluacion(ps);
    expect(r.puntuacion).toBe(95);
    expect(r.estrellas).toBe(4);
  });
  it("las estrellas no dependen de las 225 lb (Club 225 es aparte)", () => {
    const ps = codigos.slice(0, 6).map((c) => fake(c, 95));
    expect(resumirEvaluacion([...ps, fake("BENCH_PRESS", 90, { levanto225: false })]).estrellas).toBe(5);
    expect(resumirEvaluacion([...ps, fake("BENCH_PRESS", 90, { levanto225: true })]).estrellas).toBe(5);
  });
});

it("convierte pies y pulgadas", () => {
  expect(textoAPulgadas(`10'05"`)).toBe(125);
  expect(textoAPulgadas(`8'06"`)).toBe(102);
});

describe("Bench Press solo desde 15 años (Checo 2026-12-18)", () => {
  const prueba = (codigo: string, porcentaje: number, extra = {}) => ({ codigo, porcentaje, nivel: "Excelente", nr: false, faltante: false, mejor: 1, ...extra }) as unknown as ResultadoPrueba;
  const seis = ["10Y_SPLIT", "40Y_DASH", "20Y_SHUTTLE", "3CONE_DRILL", "VERTICAL_JUMP", "BROAD_JUMP"].map((c) => prueba(c, 90));

  it("15 cumplidos al 31 de diciembre del año del Combine (Checo 2026-12-23)", () => {
    expect(edadEnFecha("2012-02-14", "2027-02-13")).toBe(14);
    expect(edadEnFecha("2012-02-14", "2027-02-14")).toBe(15);
    expect(aplicaBench("2012-12-31", "2027-02-13")).toBe(true); // cumple 15 el 31 dic 2027
    expect(aplicaBench("2013-01-01", "2027-12-31")).toBe(false);
    expect(aplicaBench("2011-06-01", "2027-02-13")).toBe(true);
    expect(aplicaBench(null, "2027-02-14")).toBe(true);
  });

  it("menor de 15: 6 pruebas, completa sin Bench y puede llegar a 5 estrellas", () => {
    const r = resumirEvaluacion([...seis, prueba("BENCH_PRESS", 0, { faltante: true })], { benchAplica: false });
    expect(r.puntuacion).toBe(90);
    expect(r.estrellas).toBe(5);
    expect(r.completa).toBe(true);
    expect(r.pruebas.some((p) => p.codigo === "BENCH_PRESS")).toBe(false);
  });

  it("15 o más sin Bench: sigue el tope de 4 estrellas", () => {
    const r = resumirEvaluacion([...seis, prueba("BENCH_PRESS", 0, { nr: true, nivel: "NR" })]);
    expect(r.puntuacion).toBe(90);
    expect(r.estrellas).toBe(4);
  });
});

describe("Position Drills suman el 10 % (Checo 2026-12-18)", () => {
  const prueba = (codigo: string, porcentaje: number, extra = {}) => ({ codigo, porcentaje, nivel: "Excelente", nr: false, faltante: false, mejor: 1, ...extra }) as unknown as ResultadoPrueba;
  const seis = ["10Y_SPLIT", "40Y_DASH", "20Y_SHUTTLE", "3CONE_DRILL", "VERTICAL_JUMP", "BROAD_JUMP"].map((c) => prueba(c, 80));

  it("sin calificación de drills: igual que antes", () => {
    const r = resumirEvaluacion([...seis, prueba("BENCH_PRESS", 80)]);
    expect(r.puntuacion).toBe(80);
    expect(r.drillsPct).toBeNull();
  });

  it("Juvenil (7 pruebas): 90 % físicas + 10 % drills", () => {
    const r = resumirEvaluacion([...seis, prueba("BENCH_PRESS", 80)], { drillsPromedio: 5 });
    expect(r.puntuacionFisica).toBe(80);
    expect(r.drillsPct).toBe(100);
    expect(r.puntuacion).toBe(82); // 80 × 0.9 + 100 × 0.1
  });

  it("menor de 15 (6 pruebas): mismo 10 % de drills", () => {
    const r = resumirEvaluacion(seis, { benchAplica: false, drillsPromedio: 3 });
    expect(r.puntuacion).toBe(78); // 80 × 0.9 + 60 × 0.1
  });

  it("los drills pueden subir de estrellas, pero sin Bench (15+) sigue el tope de 4", () => {
    const altos = ["10Y_SPLIT", "40Y_DASH", "20Y_SHUTTLE", "3CONE_DRILL", "VERTICAL_JUMP", "BROAD_JUMP"].map((c) => prueba(c, 100));
    const r = resumirEvaluacion([...altos, prueba("BENCH_PRESS", 0, { nr: true, nivel: "NR" })], { drillsPromedio: 5 });
    expect(r.puntuacion).toBe(100);
    expect(r.estrellas).toBe(4);
  });
});
