import { describe, expect, it } from "vitest";
import { estacion, revisarEnvio } from "./fieldEstaciones";

describe("Field Record", () => {
  const e40 = estacion("40y")!;
  it("acepta solo la captura 1 y la falla", () => {
    expect(revisarEnvio(e40, { capturas: [{ t40: 5.12, s10: 1.74 }, {}] })).toBeNull();
    expect(revisarEnvio(e40, { capturas: [{ t40: "F", s10: "F" }, { t40: 4.98, s10: 1.7 }] })).toBeNull();
  });
  it("pide al menos un dato y revisa el split", () => {
    expect(revisarEnvio(e40, { capturas: [{}, {}] })).toMatch(/al menos/);
    expect(revisarEnvio(e40, { capturas: [{ t40: 5, s10: 6 }, {}] })).toMatch(/split/);
  });
  it("sin dato no pide valores", () => {
    expect(revisarEnvio(e40, { capturas: [], sinDato: "Lesión" })).toBeNull();
  });
  it("medidas exige estatura y peso", () => {
    expect(revisarEnvio(estacion("medidas")!, { capturas: [{ pies: 5, pulg: 10 }] })).toMatch(/obligatorios/);
    expect(revisarEnvio(estacion("medidas")!, { capturas: [{ pies: 5, pulg: 10.5, peso: 170 }] })).toBeNull();
  });
});
