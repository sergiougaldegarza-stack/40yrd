import { NextResponse, type NextRequest } from "next/server";
import { usuarioActual } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { htmlGrupos } from "@/lib/correoGrupos";
import { SIN_GRUPO } from "@/lib/fieldGrupos";

/** Vista previa del correo "Lista de grupos" tal como lo recibe el primer inscrito (no envía nada). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await usuarioActual();
  if (!u || u.estado !== "activo" || (u.rol !== "admin_general" && u.rol !== "admin_combine")) return NextResponse.redirect(new URL("/entrar", req.url));
  const sb = supabaseAdmin();
  const { data: c } = await sb.from("combines").select("nombre, sede, ciudad, fecha, hora_inicio, admin_combine_id").eq("id", id).maybeSingle();
  if (!c || (u.rol === "admin_combine" && c.admin_combine_id !== u.id)) return NextResponse.redirect(new URL("/admin/combines", req.url));
  const { data: ins } = await sb.from("inscripciones").select("folio_atleta, grupo, atletas(nombre_completo)").eq("combine_id", id).eq("estado_pago", "Pagado").order("folio_atleta");
  const lista = (ins ?? []).map((i) => ({ folio: i.folio_atleta as number, nombre: (i.atletas as unknown as { nombre_completo: string }).nombre_completo, grupo: (i.grupo as string | null) ?? SIN_GRUPO }));
  if (!lista.length) return new NextResponse("Sin inscritos pagados.", { headers: { "content-type": "text/plain; charset=utf-8" } });
  return new NextResponse(htmlGrupos({ combine: c.nombre, sede: c.sede, ciudad: c.ciudad, fecha: c.fecha, hora: c.hora_inicio, lista }, lista[0]), { headers: { "content-type": "text/html; charset=utf-8" } });
}
