import { NextResponse } from "next/server";
import { usuarioActual, esAdmin } from "@/lib/auth";
import { formatoDrillsConInscritos } from "@/lib/positionDrills";
import { supabaseAdmin } from "@/lib/supabase/server";

/** Descarga el formato de Position Drills con los inscritos del Combine (cada uno en la hoja de su posición). */
export async function GET(_: Request, ctx: RouteContext<"/admin/combines/[id]/drills">) {
  const u = await usuarioActual();
  if (!esAdmin(u) || u?.estado !== "activo") return new NextResponse("No autorizado", { status: 403 });
  const { id } = await ctx.params;
  const sb = supabaseAdmin();
  const { data: c } = await sb.from("combines").select("nombre, folio, fecha, sede, admin_combine_id").eq("id", id).single();
  if (!c) return new NextResponse("No existe", { status: 404 });
  if (u!.rol === "admin_combine" && c.admin_combine_id !== u!.id) return new NextResponse("No autorizado", { status: 403 });
  const { data: ins } = await sb.from("inscripciones")
    .select("folio_atleta, atletas(nombre_completo, posicion_principal, categorias(nombre), equipos(nombre))")
    .eq("combine_id", id).order("folio_atleta");
  type A = { nombre_completo: string; posicion_principal: string; categorias: { nombre: string } | null; equipos: { nombre: string } | null };
  const buf = await formatoDrillsConInscritos(c, (ins ?? []).map((i) => {
    const a = i.atletas as unknown as A;
    return { folio: i.folio_atleta, nombre: a.nombre_completo, posicion: a.posicion_principal, categoria: a.categorias?.nombre ?? null, equipo: a.equipos?.nombre ?? null };
  }));
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="position_drills_${c.folio}.xlsx"`,
    },
  });
}
