import { NextResponse } from "next/server";
import { usuarioActual, esAdmin } from "@/lib/auth";
import { plantillaConInscritos } from "@/lib/plantilla";
import { supabaseAdmin } from "@/lib/supabase/server";
import { SELECT_CONSENTIMIENTO, tieneConsentimiento } from "@/lib/consentimiento";

/** Descarga la plantilla de captura con la lista de inscritos ya cargada. */
export async function GET(_: Request, ctx: RouteContext<"/admin/combines/[id]/plantilla">) {
  const u = await usuarioActual();
  if (!esAdmin(u) || u?.estado !== "activo") return new NextResponse("No autorizado", { status: 403 });
  const { id } = await ctx.params;
  const sb = supabaseAdmin();
  const { data: c } = await sb.from("combines").select("folio, ciudad, sede, fecha, tipo, invita, usuarios:admin_combine_id(nombre)").eq("id", id).single();
  if (!c) return new NextResponse("No existe", { status: 404 });
  const { data: ins } = await sb.from("inscripciones")
    .select(`folio_atleta, estado_pago, atletas(tipo_documento, numero_documento, nombre_completo, posicion_principal, consentimiento_path, ${SELECT_CONSENTIMIENTO}, categorias(nombre))`)
    .eq("combine_id", id).order("folio_atleta");
  type A = { tipo_documento: string; numero_documento: string; nombre_completo: string; posicion_principal: string; consentimiento_path: string | null; consentimientos: { tipo: string; revocado_en: string | null }[] | null; categorias: { nombre: string } | null };
  const buf = await plantillaConInscritos(
    { ...c, responsable: (c.usuarios as unknown as { nombre: string } | null)?.nombre ?? null },
    (ins ?? []).map((i) => {
      const a = i.atletas as unknown as A;
      return { folio: i.folio_atleta, tipo_documento: a.tipo_documento, numero_documento: a.numero_documento, nombre: a.nombre_completo, posicion: a.posicion_principal, categoria: a.categorias?.nombre ?? null, consentimiento: tieneConsentimiento(a), pago: i.estado_pago };
    }),
  );
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="captura_${c.folio}.xlsx"`,
    },
  });
}
