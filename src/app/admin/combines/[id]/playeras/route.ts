import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { usuarioActual, esAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { GRUPOS, TALLAS, cuadroPlayeras, totalCol, totalFila } from "@/lib/playeras";

/** Descarga el cuadro de tallas de playera por posición, proyectado (Checo 2026-12-24). */
export async function GET(_: Request, ctx: RouteContext<"/admin/combines/[id]/playeras">) {
  const u = await usuarioActual();
  if (!esAdmin(u) || u?.estado !== "activo") return new NextResponse("No autorizado", { status: 403 });
  const { id } = await ctx.params;
  const sb = supabaseAdmin();
  const { data: c } = await sb.from("combines").select("nombre, folio, cupo, admin_combine_id").eq("id", id).single();
  if (!c) return new NextResponse("No existe", { status: 404 });
  if (u!.rol === "admin_combine" && c.admin_combine_id !== u!.id) return new NextResponse("No autorizado", { status: 403 });
  const { data: ins } = await sb.from("inscripciones").select("id, estado_pago, talla_playera, talla_entregada, atletas(posicion_principal)").eq("combine_id", id);
  const objetivo = c.cupo || 100;
  const { total, real, nReal, base } = cuadroPlayeras((ins ?? []).map((i) => ({
    id: i.id, estado_pago: i.estado_pago, talla_playera: i.talla_playera, talla_entregada: i.talla_entregada,
    posicion: (i.atletas as unknown as { posicion_principal?: string } | null)?.posicion_principal ?? "",
  })), objetivo);

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Tallas");
  ws.columns = [{ width: 12 }, ...TALLAS.map(() => ({ width: 9 })), { width: 9 }];
  ws.addRow([`${c.nombre} · Playeras por talla`]).font = { bold: true, size: 14 };
  ws.addRow([`${c.folio} · Proyección a ${objetivo} atletas · ${nReal} con talla real · resto: ${base === "real" ? "distribución real de los inscritos" : "estimado inicial (cálculo, no datos reales)"}`]).font = { size: 10, color: { argb: "FF475569" } };
  ws.addRow([]);
  const enc = ws.addRow(["Posición", ...TALLAS, "Total"]);
  enc.font = { bold: true, color: { argb: "FFFFFFFF" } };
  enc.eachCell((cell) => { cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } }; });
  for (const g of GRUPOS) ws.addRow([g, ...TALLAS.map((t) => total[g][t]), totalFila(total, g)]);
  ws.addRow(["Total", ...TALLAS.map((t) => totalCol(total, t)), objetivo]).font = { bold: true };
  ws.addRow([]);
  ws.addRow(["De esos, con talla real (pagados o con comprobante)"]).font = { bold: true };
  ws.addRow(["Posición", ...TALLAS, "Total"]).font = { bold: true };
  for (const g of GRUPOS) ws.addRow([g, ...TALLAS.map((t) => real[g][t]), totalFila(real, g)]);
  ws.eachRow((row, n) => { if (n > 3) row.eachCell((cell, col) => { if (col > 1) cell.alignment = { horizontal: "center" }; }); });
  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buf as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="playeras_tallas_${c.folio}.xlsx"`,
    },
  });
}
