import { aplicaBench } from "@/lib/scoring";
import { NextResponse, type NextRequest } from "next/server";
import { usuarioActual } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { ESTACIONES } from "@/lib/fieldEstaciones";
import { ordenarGrupos, posCorta, SIN_GRUPO } from "@/lib/fieldGrupos";

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Hojas impresas de respaldo de Field Record: una por estación y grupo (Medidas: una con todos). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await usuarioActual();
  if (!u || u.estado !== "activo" || (u.rol !== "admin_general" && u.rol !== "admin_combine")) return NextResponse.redirect(new URL("/entrar", req.url));
  const sb = supabaseAdmin();
  const { data: c } = await sb.from("combines").select("nombre, folio, fecha, sede, admin_combine_id").eq("id", id).maybeSingle();
  if (!c || (u.rol === "admin_combine" && c.admin_combine_id !== u.id)) return NextResponse.redirect(new URL("/admin/combines", req.url));
  const [{ data: ins }, { data: pos }] = await Promise.all([
    sb.from("inscripciones").select("folio_atleta, grupo, atletas(nombre_completo, posicion_principal, fecha_nacimiento)").eq("combine_id", id).eq("estado_pago", "Pagado"),
    sb.from("posiciones").select("codigo, orden"),
  ]);
  const orden = new Map((pos ?? []).map((p) => [p.codigo, p.orden as number]));
  const atletas = (ins ?? []).map((i) => {
    const a = i.atletas as unknown as { nombre_completo: string; posicion_principal: string; fecha_nacimiento: string | null };
    return { folio: i.folio_atleta as number, nombre: a.nombre_completo, posicion: a.posicion_principal, grupo: (i.grupo as string | null) ?? SIN_GRUPO, bench: aplicaBench(a.fecha_nacimiento, c.fecha) };
  }).sort((x, y) => (orden.get(x.posicion) ?? 99) - (orden.get(y.posicion) ?? 99) || x.folio - y.folio);
  const grupos = ordenarGrupos(atletas.map((a) => a.grupo));
  const soloEst = req.nextUrl.searchParams.get("estacion");

  const hojas: string[] = [];
  for (const e of ESTACIONES.filter((x) => !soloEst || x.codigo === soloEst)) {
    const bloques = e.codigo === "medidas" ? [{ g: "Todos", l: [...atletas].sort((a, b) => a.folio - b.folio) }] : grupos.map((g) => ({ g, l: atletas.filter((a) => a.grupo === g) }));
    for (const { g, l: todos } of bloques) {
      const l = e.codigo === "bench" ? todos.filter((a) => a.bench) : todos; // Bench solo 15 años o más
      if (!l.length) continue;
      const caps = e.dosCapturas ? [1, 2] : [1];
      const cab = caps.flatMap((n) => e.campos.map((k) => `<th>${e.dosCapturas ? `C${n} · ` : ""}${esc(k.etiqueta)}<small>${k.unidad}</small></th>`)).join("");
      const filas = l.map((a) => `<tr><td class="n">${String(a.folio).padStart(2, "0")}</td><td>${esc(a.nombre)}</td><td>${posCorta(a.posicion)}</td>${caps.flatMap(() => e.campos.map(() => "<td></td>")).join("")}<td></td></tr>`).join("");
      hojas.push(`<section><header><div><b>40 YRD · Field Record</b> · ${esc(c.nombre)} (${esc(c.folio)}) · ${esc(c.fecha ?? "")}</div><h1>${esc(e.nombre)} <span>${g === "Todos" ? "Todos los atletas" : `Grupo ${esc(g)}`} · ${l.length}</span></h1></header>
<table><thead><tr><th>Folio</th><th>Atleta</th><th>Pos</th>${cab}<th>Notas / motivo sin dato</th></tr></thead><tbody>${filas}</tbody></table>
<footer>F = falla (cuenta como intento). Respaldo del registro en tableta: capturar aquí solo si la tableta falla. Staff: __________________ Firma: __________</footer></section>`);
    }
  }
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Hojas de respaldo · ${esc(c.folio)}</title><style>
@page{size:letter landscape;margin:10mm}body{font-family:Arial,sans-serif;color:#0f172a;margin:0}
.barra{padding:12px;background:#0f172a;color:#fff;display:flex;gap:12px;align-items:center;flex-wrap:wrap}.barra a,.barra button{color:#00c795;font-weight:bold;background:none;border:1px solid #00c795;border-radius:6px;padding:6px 10px;cursor:pointer;text-decoration:none}
section{page-break-after:always;padding:8px}header div{font-size:11px;color:#475569}h1{font-size:22px;margin:4px 0 8px}h1 span{font-size:14px;color:#00a37a}
table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #94a3b8;padding:7px 5px;text-align:left}th{background:#e2e8f0;font-size:10px}th small{display:block;font-weight:normal;color:#475569}td.n{font-weight:bold;width:32px}
footer{font-size:10px;color:#475569;margin-top:6px}@media print{.barra{display:none}}</style></head><body>
<div class="barra"><button onclick="print()">🖨 Imprimir</button><a href="?">Todas</a>${ESTACIONES.map((e) => `<a href="?estacion=${e.codigo}">${esc(e.nombre)}</a>`).join("")}</div>
${hojas.join("") || "<p style='padding:20px'>No hay inscritos pagados.</p>"}</body></html>`;
  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
