import { describe, expect, it } from "vitest";
import { cuadroVacio, ESTIMADO_INICIAL, grupoPlayera, proyectar, GRUPOS, TALLAS } from "./playeras";

const total = (c: ReturnType<typeof cuadroVacio>) => GRUPOS.reduce((s, g) => s + TALLAS.reduce((x, t) => x + c[g][t], 0), 0);

describe("playeras", () => {
  it("agrupa posiciones", () => {
    expect(grupoPlayera("OL_GUARD")).toBe("OL");
    expect(grupoPlayera("DE")).toBe("DL");
    expect(grupoPlayera("S")).toBe("DB");
    expect(grupoPlayera("QB")).toBe("QB");
  });
  it("sin inscritos usa el estimado y suma 100", () => {
    const p = proyectar(cuadroVacio(), 100);
    expect(p.base).toBe("estimado");
    expect(p.total).toEqual(ESTIMADO_INICIAL);
  });
  it("los inscritos cuentan real y el resto completa el objetivo", () => {
    const r = cuadroVacio(); r.WR.M = 3; r.OL["2XL"] = 2;
    const p = proyectar(r, 100);
    expect(total(p.faltan)).toBe(95);
    expect(total(p.total)).toBe(100);
    expect(p.total.WR.M).toBeGreaterThanOrEqual(3);
  });
  it("con 20 o más inscritos proyecta con la distribución real", () => {
    const r = cuadroVacio(); r.WR.M = 20;
    const p = proyectar(r, 100);
    expect(p.base).toBe("real");
    expect(p.total.WR.M).toBe(100);
  });
});
