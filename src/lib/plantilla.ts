import "server-only";
import ExcelJS from "exceljs";
import path from "node:path";
import { type FilaCaptura } from "./captura";
import { parseIntento } from "./scoring";

/** Columnas de la hoja "Captura" (plantilla v0.2), en orden A..AF. */
const COL = {
  folio: 1, tipo_documento: 2, numero_documento: 3, nombre: 4, posicion: 5, categoria: 6, consentimiento: 7, pago: 8,
  estatura_pies: 9, estatura_pulg: 10, estatura_fracc: 11, peso: 12, brazo: 13, mano: 14, wingspan: 15,
  y10_1: 16, y10_2: 17, y40_1: 18, y40_2: 19, sh_1: 20, sh_2: 21, c3_1: 22, c3_2: 23, v_1: 24, v_2: 25, b_1: 26, b_2: 27,
  bc_1: 28, br_1: 29, bc_2: 30, br_2: 31, observaciones: 32,
  motivo_sd: 45, // AS (v0.3); las plantillas anteriores no la traen
};
const PRIMERA_FILA = 3;
const ULTIMA_FILA = 202;

function valor(c: ExcelJS.Cell): unknown {
  const v = c.value;
  if (v && typeof v === "object") {
    if ("result" in v) return (v as { result: unknown }).result; // fórmula
    if ("richText" in v) return (v as { richText: { text: string }[] }).richText.map((t) => t.text).join("");
    if ("text" in v) return (v as { text: string }).text;
  }
  return v;
}
const texto = (c: ExcelJS.Cell) => { const v = valor(c); return v == null || v === "" ? null : String(v).trim(); };
const numero = (c: ExcelJS.Cell) => { const v = parseIntento(valor(c)); return typeof v === "number" ? v : null; };

export async function leerPlantilla(buffer: ArrayBuffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const ws = wb.getWorksheet("Captura");
  if (!ws) throw new Error("El archivo no tiene la hoja «Captura». Usa la plantilla oficial del Combine.");
  if (texto(ws.getCell(2, COL.numero_documento)) !== "Numero_Documento")
    throw new Error("La hoja «Captura» no tiene las columnas esperadas (plantilla v0.2).");
  const conMotivo = texto(ws.getCell(2, COL.motivo_sd)) === "Motivo_SD";
  const filas: FilaCaptura[] = [];
  for (let r = PRIMERA_FILA; r <= ULTIMA_FILA; r++) {
    const row = ws.getRow(r);
    const cel = (k: keyof typeof COL) => row.getCell(COL[k]);
    const nombre = texto(cel("nombre"));
    const doc = texto(cel("numero_documento"));
    if (!nombre && !doc) continue;
    const par = (a: keyof typeof COL, b: keyof typeof COL) => [parseIntento(valor(cel(a))), parseIntento(valor(cel(b)))] as [ReturnType<typeof parseIntento>, ReturnType<typeof parseIntento>];
    filas.push({
      fila: r,
      folio: texto(cel("folio")),
      tipo_documento: texto(cel("tipo_documento"))?.toUpperCase() ?? null,
      numero_documento: (doc ?? "").toUpperCase(),
      nombre: nombre ?? "",
      posicion: texto(cel("posicion"))?.toUpperCase().replace(" ", "_") ?? null,
      categoria: texto(cel("categoria")),
      consentimiento: texto(cel("consentimiento")),
      pago: texto(cel("pago")),
      estatura_pies: numero(cel("estatura_pies")),
      estatura_pulg: numero(cel("estatura_pulg")),
      estatura_fracc: numero(cel("estatura_fracc")),
      peso: numero(cel("peso")),
      brazo: numero(cel("brazo")),
      mano: numero(cel("mano")),
      wingspan: numero(cel("wingspan")),
      intentos: {
        "10Y_SPLIT": par("y10_1", "y10_2"), "40Y_DASH": par("y40_1", "y40_2"),
        "20Y_SHUTTLE": par("sh_1", "sh_2"), "3CONE_DRILL": par("c3_1", "c3_2"),
        VERTICAL_JUMP: par("v_1", "v_2"), BROAD_JUMP: par("b_1", "b_2"),
      },
      bench: [
        { carga: parseIntento(valor(cel("bc_1"))), reps: parseIntento(valor(cel("br_1"))) },
        { carga: parseIntento(valor(cel("bc_2"))), reps: parseIntento(valor(cel("br_2"))) },
      ],
      observaciones: texto(cel("observaciones")),
      motivo_sd: conMotivo ? texto(cel("motivo_sd")) : null,
    });
  }
  const datosCombine: Record<string, string> = {};
  wb.getWorksheet("Datos_Combine")?.eachRow((row) => {
    const k = texto(row.getCell(1)); const v = texto(row.getCell(2));
    if (k && v) datosCombine[k] = v;
  });
  return { filas, datosCombine };
}

export interface Inscrito {
  folio: number; tipo_documento: string; numero_documento: string; nombre: string;
  posicion: string; categoria: string | null; consentimiento: boolean; pago: string;
}

/** Plantilla oficial con la lista de inscritos ya cargada (Módulo 11, sección 4). */
export async function plantillaConInscritos(combine: { folio: string; ciudad: string; sede: string; fecha: string; tipo: string; invita: string | null; responsable: string | null }, inscritos: Inscrito[]) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path.join(process.cwd(), "plantillas", "plantilla_captura_combine.xlsx"));
  const ws = wb.getWorksheet("Captura")!;
  inscritos.slice(0, ULTIMA_FILA - PRIMERA_FILA + 1).forEach((a, i) => {
    const row = ws.getRow(PRIMERA_FILA + i);
    row.getCell(COL.folio).value = a.folio;
    row.getCell(COL.tipo_documento).value = a.tipo_documento;
    row.getCell(COL.numero_documento).value = a.numero_documento;
    row.getCell(COL.nombre).value = a.nombre;
    row.getCell(COL.posicion).value = a.posicion;
    row.getCell(COL.categoria).value = a.categoria;
    row.getCell(COL.consentimiento).value = a.consentimiento ? "Sí" : "No";
    row.getCell(COL.pago).value = a.pago === "Pagado" || a.pago === "Por validar" ? a.pago : "Pendiente";
  });
  const dc = wb.getWorksheet("Datos_Combine");
  if (dc) {
    const valores: Record<string, string | null> = {
      "Folio del Combine": combine.folio, Ciudad: combine.ciudad, Sede: combine.sede,
      "Fecha (dd/mm/aaaa)": combine.fecha.split("-").reverse().join("/"), "Tipo (Propio / Por invitación)": combine.tipo,
      "Liga o equipo que invita": combine.invita, "Administrador de Combine responsable": combine.responsable,
    };
    dc.eachRow((row) => { const k = String(row.getCell(1).value ?? ""); if (k in valores && valores[k]) row.getCell(2).value = valores[k]; });
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}
