import { NextResponse, type NextRequest } from "next/server";
import { usuarioActual } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { entrarConCodigo } from "@/lib/fieldRecord";

/** Botón "Abrir Field Record" del Admin: entra directo a las estaciones, sin escribir la clave. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await usuarioActual();
  const volver = new URL(`/admin/combines/${id}`, req.url);
  if (!u || u.estado !== "activo" || (u.rol !== "admin_general" && u.rol !== "admin_combine")) return NextResponse.redirect(new URL("/entrar", req.url));
  const { data: c } = await supabaseAdmin().from("combines").select("field_record, field_codigo, admin_combine_id").eq("id", id).maybeSingle();
  if (!c || (u.rol === "admin_combine" && c.admin_combine_id !== u.id)) return NextResponse.redirect(new URL("/admin/combines", req.url));
  if (!c.field_record || !c.field_codigo || !(await entrarConCodigo(c.field_codigo, id))) return NextResponse.redirect(volver);
  return NextResponse.redirect(new URL("/field", req.url));
}
