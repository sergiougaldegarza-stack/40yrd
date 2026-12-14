import "server-only";
import ExcelJS from "exceljs";
import { supabaseAdmin, supabasePublico } from "./supabase/server";
import { normalizarHighlights } from "./highlights";
import { estatura } from "./formato";
import { urlSitio } from "./correo";

/**
 * Coach Data (Checo 2026-12-14): resultados de un Combine en Excel para coaches aprobados y el Admin General.
 * Combine completo, una sola hoja sin pestañas. Solo atletas públicos (con consentimiento y evaluación
 * publicada), con AÑO de nacimiento; nunca CURP/pasaporte, fecha completa, correo ni datos del tutor.
 */

const PRUEBAS_XLS = [
  { codigo: "10Y_SPLIT", titulo: "10 Yd Split (s)", fmt: "0.00" },
  { codigo: "40Y_DASH", titulo: "40 Yd Dash (s)", fmt: "0.00" },
  { codigo: "20Y_SHUTTLE", titulo: "20 Yd Shuttle (s)", fmt: "0.00" },
  { codigo: "3CONE_DRILL", titulo: "3-Cone (s)", fmt: "0.00" },
  { codigo: "VERTICAL_JUMP", titulo: "Vertical (in)", fmt: "0.0" },
  { codigo: "BROAD_JUMP", titulo: "Broad Jump (in)", fmt: "0" },
] as const;

type Res = { evaluacion_id: string; prueba_codigo: string; nr: boolean | null; mejor: number | null; carga_mejor: number | null; reps_mejor: number | null; porcentaje: number | null; nivel: string | null };
type Calif = { drill: string; nivel: number | null };

/** Combines con al menos una evaluación publicada de un atleta público. */
export async function combinesConResultados() {
  const sb = supabaseAdmin();
  // Las vistas públicas se leen con la llave pública (la llave secreta no tiene permiso sobre ellas).
  const { data } = await supabasePublico().from("v_evaluaciones_publicas").select("combine_id, combine, ciudad, fecha").eq("oficial", true);
  const m = new Map<string, { id: string; nombre: string; ciudad: string; fecha: string; atletas: number }>();
  for (const e of data ?? []) {
    const x = m.get(e.combine_id) ?? { id: e.combine_id, nombre: e.combine, ciudad: e.ciudad, fecha: e.fecha, atletas: 0 };
    x.atletas++;
    m.set(e.combine_id, x);
  }
  const ids = [...m.keys()];
  const folios = ids.length ? (await sb.from("combines").select("id, folio, sede").in("id", ids)).data ?? [] : [];
  return [...m.values()]
    .map((c) => ({ ...c, folio: folios.find((f) => f.id === c.id)?.folio ?? "", sede: folios.find((f) => f.id === c.id)?.sede ?? "" }))
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export async function excelCoachData(combineId: string): Promise<{ buffer: ArrayBuffer; nombre: string; atletas: number } | null> {
  const sb = supabaseAdmin();
  const { data: co } = await sb.from("combines").select("id, folio, nombre, ciudad, sede, fecha").eq("id", combineId).maybeSingle();
  if (!co) return null;
  const pub = supabasePublico();
  const { data: evs } = await pub.from("v_evaluaciones_publicas").select("id, atleta_id, posicion, puntuacion, estrellas, num_nr, levanto_225").eq("combine_id", combineId).eq("oficial", true);
  if (!evs?.length) return null;
  const idsAtl = evs.map((e) => e.atleta_id);
  const [{ data: atls }, { data: res }, { data: fichas }, { data: drills }, { data: hls }] = await Promise.all([
    pub.from("v_atletas_publicos").select("id, folio_publico, nombre_completo, anio_nacimiento, pais, ciudad, posicion_secundaria, liga, categoria, equipo").in("id", idsAtl),
    pub.from("v_resultados_publicos").select("evaluacion_id, prueba_codigo, nr, mejor, carga_mejor, reps_mejor, porcentaje, nivel").in("evaluacion_id", evs.map((e) => e.id)),
    sb.from("fichas_combine").select("atleta_id, estatura_pulg, peso_lb, brazo_pulg, mano_pulg, wingspan_pulg").eq("combine_id", combineId).in("atleta_id", idsAtl),
    pub.from("v_drills_publicos").select("atleta_id, grupo, calificaciones, promedio, estrellas").eq("combine_id", combineId),
    pub.from("v_highlights_publicos").select("atleta_id, highlights_url").in("atleta_id", idsAtl),
  ]);
  const porAtleta = <T extends { atleta_id: string }>(xs: T[] | null) => new Map((xs ?? []).map((x) => [x.atleta_id, x]));
  const A = new Map((atls ?? []).map((a) => [a.id, a]));
  const F = porAtleta(fichas), D = porAtleta(drills), H = porAtleta(hls);
  const R = new Map<string, Map<string, Res>>();
  for (const r of (res ?? []) as Res[]) R.set(r.evaluacion_id, (R.get(r.evaluacion_id) ?? new Map()).set(r.prueba_codigo, r));

  const filas = evs
    .filter((e) => A.has(e.atleta_id))
    .sort((a, b) => Number(b.puntuacion ?? -1) - Number(a.puntuacion ?? -1) || A.get(a.atleta_id)!.nombre_completo.localeCompare(A.get(b.atleta_id)!.nombre_completo));

  const wb = new ExcelJS.Workbook();
  wb.creator = "40 YRD";
  const ws = wb.addWorksheet("Coach Data", { views: [{ state: "frozen", ySplit: 4, xSplit: 2 }] });
  const cols: { header: string; key: string; width: number; fmt?: string }[] = [
    { header: "Lugar", key: "lugar", width: 7 },
    { header: "Nombre", key: "nombre", width: 30 },
    { header: "Año nac.", key: "anio", width: 8 },
    { header: "Posición", key: "pos", width: 9 },
    { header: "Posición 2", key: "pos2", width: 9 },
    { header: "Liga", key: "liga", width: 10 },
    { header: "Categoría", key: "cat", width: 14 },
    { header: "Equipo", key: "equipo", width: 24 },
    { header: "Ciudad", key: "ciudad", width: 14 },
    { header: "País", key: "pais", width: 6 },
    { header: "Estatura", key: "estatura", width: 10 },
    { header: "Estatura (in)", key: "estatura_in", width: 9, fmt: "0.00" },
    { header: "Peso (lb)", key: "peso", width: 9, fmt: "0.0" },
    { header: "Largo de brazo (in)", key: "brazo", width: 10, fmt: "0.00" },
    { header: "Tamaño de mano (in)", key: "mano", width: 10, fmt: "0.00" },
    { header: "Wingspan (in)", key: "wingspan", width: 10, fmt: "0.00" },
    ...PRUEBAS_XLS.flatMap((p) => [
      { header: p.titulo, key: p.codigo, width: 11, fmt: p.fmt },
      { header: "Nivel", key: `${p.codigo}_n`, width: 10 },
    ]),
    { header: "Bench carga (lb)", key: "bench_carga", width: 10, fmt: "0" },
    { header: "Bench reps", key: "bench_reps", width: 8, fmt: "0" },
    { header: "Nivel", key: "bench_n", width: 10 },
    { header: "Levantó 225 lb", key: "l225", width: 9 },
    { header: "Puntuación", key: "puntos", width: 10, fmt: "0.00" },
    { header: "Estrellas", key: "estrellas", width: 9 },
    { header: "Position Drills (grupo)", key: "pd_grupo", width: 10 },
    { header: "Position Drills (promedio 1–5)", key: "pd_prom", width: 11, fmt: "0.0" },
    { header: "Position Drills por drill (1–5)", key: "pd_detalle", width: 60 },
    { header: "Highlights", key: "hl", width: 32 },
    { header: "Perfil 40 YRD", key: "perfil", width: 22 },
  ];

  ws.mergeCells(1, 1, 1, 12);
  ws.getCell(1, 1).value = `40 YRD · Coach Data · ${co.nombre} · ${co.ciudad} · ${co.fecha}`;
  ws.getCell(1, 1).font = { bold: true, size: 14, color: { argb: "FF0F172A" } };
  ws.mergeCells(2, 1, 2, 12);
  ws.getCell(2, 1).value = `Folio ${co.folio} · ${filas.length} atletas con resultados publicados. Uso exclusivo del coach que lo descargó, con fines deportivos y de reclutamiento; no compartir con terceros. Descargado ${new Date().toLocaleString("es-MX", { timeZone: "America/Mexico_City" })}.`;
  ws.getCell(2, 1).font = { italic: true, size: 9, color: { argb: "FF64748B" } };

  const cab = ws.getRow(4);
  cols.forEach((c, i) => {
    ws.getColumn(i + 1).width = c.width;
    if (c.fmt) ws.getColumn(i + 1).numFmt = c.fmt;
    const cel = cab.getCell(i + 1);
    cel.value = c.header;
  });
  cab.font = { bold: true, color: { argb: "FFFFFFFF" } };
  cab.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
  cab.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  cab.height = 42;
  const idx = (k: string) => cols.findIndex((c) => c.key === k) + 1;

  filas.forEach((e, i) => {
    const a = A.get(e.atleta_id)!;
    const f = F.get(e.atleta_id);
    const rs = R.get(e.id) ?? new Map<string, Res>();
    const d = D.get(e.atleta_id);
    const hl = H.get(e.atleta_id)?.highlights_url;
    const hlOk = hl ? normalizarHighlights(hl) : null;
    const url = hlOk && "url" in hlOk ? hlOk.url : null;
    const bench = rs.get("BENCH_PRESS");
    const val = (r?: Res) => (r && !r.nr && r.mejor != null ? Number(r.mejor) : r ? "SD" : "");
    const nivel = (r?: Res) => (r?.nr || r?.nivel === "NR" ? "SD" : r?.nivel ?? "");
    const fila: Record<string, unknown> = {
      lugar: i + 1, nombre: a.nombre_completo, anio: a.anio_nacimiento, pos: e.posicion, pos2: a.posicion_secundaria ?? "",
      liga: a.liga ?? "", cat: a.categoria ?? "", equipo: a.equipo ?? "", ciudad: a.ciudad ?? "", pais: a.pais,
      estatura: f?.estatura_pulg ? estatura(Number(f.estatura_pulg)) : "", estatura_in: f?.estatura_pulg != null ? Number(f.estatura_pulg) : "",
      peso: f?.peso_lb != null ? Number(f.peso_lb) : "", brazo: f?.brazo_pulg != null ? Number(f.brazo_pulg) : "",
      mano: f?.mano_pulg != null ? Number(f.mano_pulg) : "", wingspan: f?.wingspan_pulg != null ? Number(f.wingspan_pulg) : "",
      bench_carga: bench && !bench.nr && bench.carga_mejor != null ? Number(bench.carga_mejor) : bench ? "SD" : "",
      bench_reps: bench && !bench.nr && bench.reps_mejor != null ? Number(bench.reps_mejor) : "",
      bench_n: nivel(bench), l225: e.levanto_225 ? "Sí" : "No",
      puntos: e.puntuacion != null ? Number(e.puntuacion) : "", estrellas: e.estrellas ? "★".repeat(e.estrellas) : "",
      pd_grupo: d?.grupo ?? "", pd_prom: d?.promedio != null ? Number(d.promedio) : "",
      pd_detalle: d ? ((d.calificaciones ?? []) as Calif[]).filter((c) => c.nivel != null).map((c) => `${c.drill}: ${c.nivel}`).join(" · ") : "",
      hl: "", perfil: "",
    };
    for (const p of PRUEBAS_XLS) { const r = rs.get(p.codigo); fila[p.codigo] = val(r); fila[`${p.codigo}_n`] = nivel(r); }
    const row = ws.getRow(5 + i);
    cols.forEach((c, j) => { row.getCell(j + 1).value = fila[c.key] as ExcelJS.CellValue; });
    const perfilUrl = `${urlSitio()}/atletas/${a.id}`;
    row.getCell(idx("perfil")).value = { text: `Folio ${a.folio_publico ?? ""}`.trim(), hyperlink: perfilUrl };
    row.getCell(idx("perfil")).font = { color: { argb: "FF047857" }, underline: true };
    if (url) {
      row.getCell(idx("hl")).value = { text: url, hyperlink: url };
      row.getCell(idx("hl")).font = { color: { argb: "FF047857" }, underline: true };
    }
    row.getCell(idx("estrellas")).font = { color: { argb: "FFB7791F" } };
    row.eachCell({ includeEmpty: true }, (c) => { c.border = { bottom: { style: "thin", color: { argb: "FFD0D5DD" } } }; });
  });
  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: cols.length } };
  ws.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

  const buffer = (await wb.xlsx.writeBuffer()) as ArrayBuffer;
  return { buffer, nombre: `40YRD_CoachData_${co.folio}.xlsx`, atletas: filas.length };
}
