import { describe, expect, it } from "vitest";
import { fechaCierre, inscripcionAbierta, leerListaSede, precioPara, type CombineVenta } from "./precioInscripcion";

const c: CombineVenta = { fecha: "2027-02-14", publicado: true, inscripciones_abiertas: true, inscripcion_cierra: null, precio: 1000, equipo_sede_id: 7, descuento_sede_pct: 20 };

describe("inscripción en línea", () => {
  it("cierra 7 días antes por omisión", () => {
    expect(fechaCierre(c)).toBe("2027-02-07");
    expect(inscripcionAbierta(c, "2027-02-07")).toBe(true);
    expect(inscripcionAbierta(c, "2027-02-08")).toBe(false);
  });
  it("nunca abre el mismo día aunque el cierre esté mal capturado", () => {
    expect(fechaCierre({ ...c, inscripcion_cierra: "2027-02-20" })).toBe("2027-02-13");
  });
  it("requiere precio, publicado y abierto", () => {
    expect(inscripcionAbierta({ ...c, precio: null }, "2027-01-01")).toBe(false);
    expect(inscripcionAbierta({ ...c, publicado: false }, "2027-01-01")).toBe(false);
    expect(inscripcionAbierta({ ...c, inscripciones_abiertas: false }, "2027-01-01")).toBe(false);
  });
  it("descuento solo si es del equipo sede Y está en la lista", () => {
    expect(precioPara(c, { equipo_id: 7 }, true)).toEqual({ monto: 800, descuento: true });
    expect(precioPara(c, { equipo_id: 7 }, false)).toEqual({ monto: 1000, descuento: false });
    expect(precioPara(c, { equipo_id: 3 }, true)).toEqual({ monto: 1000, descuento: false });
  });
  it("lee la lista pegada", () => {
    expect(leerListaSede("abcd010101hqtxxx01, Juan\n\n  XYZ999 \nmal\nABCD010101HQTXXX01")).toEqual([
      { numero_documento: "ABCD010101HQTXXX01", nombre: "Juan" },
      { numero_documento: "XYZ999", nombre: null },
    ]);
  });
});
