import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { formatoDrillsConInscritos, leerFormatoDrills, resumenDrills, hojaDePosicion, HOJAS } from "./positionDrills";

const inscritos = [
  { folio: 1, nombre: "Diego Prueba", posicion: "QB", categoria: "Juvenil", equipo: "A" },
  { folio: 2, nombre: "Leo Prueba", posicion: "OL_TACKLE", categoria: "Juvenil", equipo: "B" },
  { folio: 3, nombre: "Iker Prueba", posicion: "S", categoria: "Juvenil", equipo: "C" },
  { folio: 4, nombre: "Seba Prueba", posicion: "CB", categoria: "Juvenil", equipo: "C" },
];

async function llenar(f: (wb: ExcelJS.Workbook) => void) {
  const buf = await formatoDrillsConInscritos({ nombre: "Combine prueba", folio: "QRO-T", fecha: "2026-12-12", sede: "Qro" }, inscritos);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ArrayBuffer);
  f(wb);
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

describe("Position Drills", () => {
  it("agrupa posiciones en hojas", () => {
    expect(hojaDePosicion("CB")).toBe("DB");
    expect(hojaDePosicion("DE")).toBe("DL");
    expect(hojaDePosicion("OL_CENTER")).toBe("OL");
    expect(hojaDePosicion("RB")).toBe("RB-FB");
    for (const h of HOJAS) expect(h.drills).toHaveLength(4); // exactamente 4 por posición (Checo 2026-12-22)
  });

  it("promedio y estrellas ignoran drills no hechos", () => {
    expect(resumenDrills([{ nivel: 5 }, { nivel: 4 }, { nivel: null }, { nivel: 2 }])).toEqual({ marcados: 3, promedio: 3.7, estrellas: 4 });
  });

  it("lee el formato lleno: atletas en su hoja, en orden de Inscritos", async () => {
    const buf = await llenar((wb) => {
      const db = wb.getWorksheet("DB")!;
      db.getCell(8, 4).value = "Élite"; db.getCell(8, 5).value = "muy bueno";
      db.getCell(9, 4).value = "Aceptable";
      wb.getWorksheet("QB")!.getCell(3, 10).value = "Coach X";
      wb.getWorksheet("QB")!.getCell(8, 4).value = "En desarrollo";
    });
    const r = await leerFormatoDrills(buf);
    expect(r.errores).toEqual([]);
    expect(r.folioCombine).toBe("QRO-T");
    const iker = r.filas.find((f) => f.folio === 3)!;
    expect(iker.hoja).toBe("DB");
    expect(iker.calificaciones.slice(0, 2).map((c) => c.nivel)).toEqual([5, 4]);
    expect(r.filas.find((f) => f.folio === 4)!.calificaciones[0].nivel).toBe(3);
    expect(r.filas.find((f) => f.folio === 1)!.coach).toBe("Coach X");
    expect(r.filas.some((f) => f.folio === 2)).toBe(false); // OL sin calificar
  });

  it("marca el renglón con opción inválida o sin atleta", async () => {
    const buf = await llenar((wb) => {
      wb.getWorksheet("QB")!.getCell(8, 5).value = "Excelente";
      wb.getWorksheet("QB")!.getCell(9, 4).value = "Élite";
    });
    const r = await leerFormatoDrills(buf);
    expect(r.errores.map((e) => [e.hoja, e.fila])).toEqual([["QB", 8], ["QB", 9]]);
  });
});
