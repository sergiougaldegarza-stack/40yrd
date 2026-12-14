import { describe, expect, it } from "vitest";
import { generarGrupos, ordenarGrupos, sugerirGrupos, totalesPorGrupo } from "./fieldGrupos";

const ins = (pos: string[]) => pos.map((p, k) => ({ id: `a${k}`, posicion: p, folio: k + 1 }));

describe("grupos de rotación", () => {
  it("asigna por posición y deja fuera las no marcadas", () => {
    const m = generarGrupos({ grupos: [{ nombre: "G1", posiciones: ["OL_TACKLE", "DE"] }, { nombre: "G2", posiciones: ["WR"] }], tope: null }, ins(["OL_TACKLE", "WR", "QB", "DE"]));
    expect(["a0", "a1", "a2", "a3"].map((k) => m.get(k))).toEqual(["G1", "G2", "Sin grupo", "G1"]);
  });
  it("parte en partes parejas si rebasa el tope", () => {
    const m = generarGrupos({ grupos: [{ nombre: "G1", posiciones: ["OL_GUARD"] }], tope: 4 }, ins(Array(10).fill("OL_GUARD")));
    const n = [...m.values()];
    expect(n.filter((x) => x === "G1a").length).toBe(4);
    expect(n.filter((x) => x === "G1b").length).toBe(4);
    expect(n.filter((x) => x === "G1c").length).toBe(2);
  });
  it("ordena natural", () => {
    expect(ordenarGrupos(["G10", "Sin grupo", "G2", "G1b", "G1a"])).toEqual(["G1a", "G1b", "G2", "G10", "Sin grupo"]);
  });
  it("sugiere grupos parejos (ej. Checo: 2 QB, sin LB ni TE)", () => {
    const c = { QB: 2, WR: 8, RB: 6, CB: 7, S: 3, OL_TACKLE: 5, OL_GUARD: 4, DT: 4, DE: 5 };
    const g = sugerirGrupos(c, 4);
    const t = totalesPorGrupo(g, c);
    expect(t.reduce((a, b) => a + b, 0)).toBe(44);
    expect(Math.max(...t) - Math.min(...t)).toBeLessThanOrEqual(2);
    expect(g.flatMap((x) => x.posiciones).sort()).toEqual(Object.keys(c).sort());
  });
});
