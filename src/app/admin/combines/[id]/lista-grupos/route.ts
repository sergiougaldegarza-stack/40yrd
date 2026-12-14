import { NextResponse, type NextRequest } from "next/server";
import { usuarioActual } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { ordenarGrupos, SIN_GRUPO } from "@/lib/fieldGrupos";

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** Lista de grupos para enviar a los inscritos 1–2 días antes (Checo): solo folio de inscripción, nombre completo y grupo (Checo 2026-12-14). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await usuarioActual();
  if (!u || u.estado !== "activo" || (u.rol !== "admin_general" && u.rol !== "admin_combine")) return NextResponse.redirect(new URL("/entrar", req.url));
  const sb = supabaseAdmin();
  const { data: c } = await sb.from("combines").select("nombre, folio, fecha, sede, hora_inicio, admin_combine_id").eq("id", id).maybeSingle();
  if (!c || (u.rol === "admin_combine" && c.admin_combine_id !== u.id)) return NextResponse.redirect(new URL("/admin/combines", req.url));
  const [{ data: ins }, { data: pos }] = await Promise.all([
    sb.from("inscripciones").select("folio_atleta, grupo, atletas(nombre_completo, posicion_principal)").eq("combine_id", id).eq("estado_pago", "Pagado"),
    sb.from("posiciones").select("codigo, orden"),
  ]);
  const orden = new Map((pos ?? []).map((p) => [p.codigo, p.orden as number]));
  const atletas = (ins ?? []).map((i) => {
    const a = i.atletas as unknown as { nombre_completo: string; posicion_principal: string };
    return { folio: i.folio_atleta as number, nombre: a.nombre_completo, posicion: a.posicion_principal, grupo: (i.grupo as string | null) ?? SIN_GRUPO };
  }).sort((x, y) => (orden.get(x.posicion) ?? 99) - (orden.get(y.posicion) ?? 99) || x.folio - y.folio);
  const grupos = ordenarGrupos(atletas.map((a) => a.grupo));
  const bloques = grupos.map((g) => {
    const l = atletas.filter((a) => a.grupo === g);
    return `<div class="g"><h2>${g === SIN_GRUPO ? "Sin grupo" : `Grupo ${esc(g)}`}<span>${l.length} atletas</span></h2><table>${l
      .map((a) => `<tr><td class="n">#${String(a.folio).padStart(2, "0")}</td><td>${esc(a.nombre)}</td></tr>`).join("")}</table></div>`;
  }).join("");
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Grupos · ${esc(c.folio)}</title><style>
@page{size:letter;margin:12mm}body{font-family:Arial,sans-serif;color:#0f172a;margin:0}
.barra{padding:12px;background:#0f172a;color:#fff;display:flex;gap:12px;align-items:center}.barra button{color:#00c795;font-weight:bold;background:none;border:1px solid #00c795;border-radius:6px;padding:6px 10px;cursor:pointer}
main{padding:16px}header{border-bottom:3px solid #00c795;margin-bottom:12px;padding-bottom:8px}header b{color:#00a37a;letter-spacing:.1em;font-size:12px}h1{margin:4px 0;font-size:24px}header p{margin:0;color:#475569;font-size:13px}
.gs{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}.g{border:1px solid #cbd5e1;border-radius:8px;padding:10px;break-inside:avoid}
h2{margin:0 0 6px;font-size:18px}h2 span{display:block;font-size:11px;color:#475569;font-weight:normal}table{width:100%;border-collapse:collapse;font-size:13px}td{padding:3px 2px;border-top:1px solid #e2e8f0}td.n{font-weight:bold;width:38px}td.p{text-align:right;font-weight:bold;color:#475569;font-size:11px}
footer{margin-top:12px;font-size:11px;color:#475569}@media print{.barra{display:none}}</style></head><body>
<div class="barra"><button onclick="print()">🖨 Imprimir o guardar PDF</button><span>Para compartir con los inscritos: folio, nombre completo y grupo.</span></div>
<main><header><b>40 YRD · COMBINE</b><h1>${esc(c.nombre)} · Grupos</h1><p>${esc(c.folio)} · ${esc(c.sede ?? "")} · ${esc(c.fecha ?? "")}${c.hora_inicio ? ` · ${esc(String(c.hora_inicio).slice(0, 5))}` : ""}</p></header>
<div class="gs">${bloques || "<p>Aún no hay grupos guardados.</p>"}</div>
<footer>Ubica tu grupo por tu folio. Al llegar, regístrate y busca la lona de tu grupo. Llega 30 minutos antes con ropa deportiva, cleats y agua.</footer></main></body></html>`;
  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
