import { describe, expect, it } from "vitest";
import { FORMACIONES, enLinea } from "./formaciones";

describe("formaciones de Football IQ", () => {
  for (const f of FORMACIONES) {
    it(`${f.nombre}: 11 jugadores y 7 en la línea`, () => {
      expect(f.jugadores.length).toBe(11);
      expect(enLinea(f)).toBe(7);
      expect(f.jugadores.filter((j) => j.t === "QB")).toHaveLength(1);
    });
  }
});
