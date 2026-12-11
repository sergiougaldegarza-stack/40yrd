import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { leerPlantilla, plantillaConInscritos } from "./plantilla";
import { alertasFila, calcularFila, estadoFila } from "./captura";

// Datos 100% ficticios (no son atletas reales)
const inscritos = [
  { folio: 1, tipo_documento: "CURP", numero_documento: "XEXX010101HNEXXXA4", nombre: "Atleta Ficticio Uno", posicion: "RB", categoria: "Juvenil", consentimiento: true, pago: "Pagado" },
  { folio: 2, tipo_documento: "CURP", numero_documento: "XEXX020202HNEXXXA5", nombre: "Atleta Ficticio Dos", posicion: "WR", categoria: "Juvenil", consentimiento: false, pago: "Pendiente" },
];

async function llenar() {
  const buf = await plantillaConInscritos({ folio: "QRO-TEST", ciudad: "Querétaro", sede: "Sede", fecha: "2027-01-20", tipo: "Propio", invita: null, responsable: null }, inscritos);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ArrayBuffer);
  const ws = wb.getWorksheet("Captura")!;
  // Fila 3: completa. I..O = ficha; P..AE = pruebas
  const f3 = [5, 9, 0.5, 176, 31, 9, 74, 1.62, 1.6, 4.95, 4.9, 4.4, "F", 7.3, 7.2, 30, 31.5, 110, 112, 155, 12, "F", "F"];
  f3.forEach((v, i) => (ws.getRow(3).getCell(9 + i).value = v));
  // Fila 4: le faltan pruebas y tiene un 40Y sospechoso
  const f4 = [5, 6, 0, 140, 29, 8, 70, 1.7, null, 4.1, null, "NR", "NR"];
  f4.forEach((v, i) => (ws.getRow(4).getCell(9 + i).value = v));
  ws.getRow(4).getCell(45).value = "Lesión"; // Motivo_SD (AS)
  return wb.xlsx.writeBuffer();
}

describe("plantilla de captura", () => {
  it("lee, valida y calcula", async () => {
    const buf = await llenar();
    const { filas, datosCombine } = await leerPlantilla(buf as ArrayBuffer);
    expect(datosCombine["Folio del Combine"]).toBe("QRO-TEST");
    expect(filas).toHaveLength(2);
    const [a, b] = filas;
    expect(a.intentos["40Y_DASH"]).toEqual([4.95, 4.9]);
    expect(a.bench[0]).toEqual({ carga: 155, reps: 12 });
    const al = alertasFila(a, new Set());
    expect(estadoFila(al)).toBe("LISTO CON AVISOS"); // carga distinta a su división
    const est = new Map<string, { id: number; valor: number }>();
    const v: Record<string, number> = { "10Y_SPLIT": 1.5, "40Y_DASH": 4.53, "20Y_SHUTTLE": 4.15, "3CONE_DRILL": 6.8, BENCH_PRESS: 23, VERTICAL_JUMP: 38, BROAD_JUMP: 124 };
    Object.entries(v).forEach(([k, x], i) => est.set(`RB|${k}`, { id: i, valor: x }));
    const r = calcularFila(a, est);
    expect(r.completa).toBe(true);
    expect(r.pruebas.find((p) => p.codigo === "BENCH_PRESS")!.porcentaje).toBeCloseTo(41.11, 1);
    expect(b.motivo_sd).toBe("Lesión");
    const alb = alertasFila({ ...b, motivo_sd: null }, new Set());
    expect(alb).toContain("Confirmar 40Y");
    expect(alb.some((x) => x.includes("sin dato: elige el motivo"))).toBe(true);
    expect(estadoFila(alb)).toBe("REVISAR");
  });

  it("con motivo, las pruebas vacías quedan SD y la evaluación se completa", async () => {
    const { filas } = await leerPlantilla((await llenar()) as ArrayBuffer);
    const b = { ...filas[1], intentos: { ...filas[1].intentos, "40Y_DASH": [4.9, null] as [number, null] } };
    const al = alertasFila(b, new Set());
    expect(al.some((x) => x.startsWith("Aviso: ") && x.includes("SD (Lesión)"))).toBe(true);
    expect(estadoFila(al)).not.toBe("REVISAR");
    const est = new Map<string, { id: number; valor: number }>();
    ["10Y_SPLIT", "40Y_DASH", "20Y_SHUTTLE", "3CONE_DRILL", "BENCH_PRESS", "VERTICAL_JUMP", "BROAD_JUMP"].forEach((k, i) => est.set(`WR|${k}`, { id: i, valor: 5 }));
    const r = calcularFila(b, est);
    expect(r.completa).toBe(true);
    expect(r.pruebas.filter((p) => p.nr).length).toBeGreaterThan(0);
    const sinMotivo = calcularFila({ ...b, motivo_sd: null }, est);
    expect(sinMotivo.completa).toBe(false);
  });
});
