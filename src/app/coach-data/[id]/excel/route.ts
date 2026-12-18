import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { usuarioActual } from "@/lib/auth";
import { auditar } from "@/lib/auditoria";
import { excelCoachData } from "@/lib/coachData";
import { supabaseAdmin } from "@/lib/supabase/server";
import { aceptoReglasCoach } from "@/lib/reglasCoach";

/** Descarga de Coach Data: solo coaches aprobados y el Admin General. Cada descarga queda en la bitácora. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await usuarioActual();
  if (!u || u.estado !== "activo" || (u.rol !== "coach" && u.rol !== "admin_general")) return new NextResponse("No autorizado", { status: 403 });
  if (!(await aceptoReglasCoach(u))) return new NextResponse("Primero acepta las Reglas para Coaches en Coach Data.", { status: 403 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Combine no válido", { status: 400 });
  const xls = await excelCoachData(id);
  if (!xls) return new NextResponse("Este Combine aún no tiene resultados publicados", { status: 404 });
  const h = await headers();
  const { error } = await supabaseAdmin().from("descargas_coach_data").insert({
    usuario_id: u.id, rol: u.rol, combine_id: id, num_atletas: xls.atletas,
    ip: h.get("x-forwarded-for")?.split(",")[0] ?? null, dispositivo: h.get("user-agent")?.slice(0, 250) ?? null,
  });
  // Sin registro en la bitácora no hay descarga (datos de menores).
  if (error) { console.error(error); return new NextResponse("No se pudo registrar la descarga. Intenta de nuevo.", { status: 500 }); }
  await auditar({ usuario_id: u.id, accion: "descarga_coach_data", tabla: "combines", registro_id: id, despues: { atletas: xls.atletas } });
  return new NextResponse(new Uint8Array(xls.buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${xls.nombre}"`,
      "Cache-Control": "no-store",
    },
  });
}
