import "server-only";
import { enviarCorreo, urlSitio } from "@/lib/correo";
import { supabaseAdmin } from "@/lib/supabase/server";
import { SIN_GRUPO } from "@/lib/fieldGrupos";

/**
 * Correo "Aviso de grupo" (Checo 2026-12-14): 1–2 días antes del Combine, a todos los inscritos pagados.
 * Cada quien recibe SOLO su folio, su nombre y su grupo (Checo: no mostrar la lista completa).
 */
const esc = (t: string) => t.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

export interface FilaGrupo { folio: number; nombre: string; grupo: string }
export interface DatosGrupos { combine: string; sede: string; ciudad: string; fecha: string; hora: string | null; lista: FilaGrupo[] }

export function htmlGrupos(d: DatosGrupos, para: FilaGrupo, sitio = urlSitio()) {
  const corto = para.nombre.trim().split(/\s+/)[0] ?? para.nombre;
  const f = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${d.fecha}T12:00:00Z`));
  const hora = d.hora ? String(d.hora).slice(0, 5) : null;
  const llegada = hora ? (() => { const [h, m] = hora.split(":").map(Number); const t = h * 60 + m - 30; return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; })() : null;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#0b1222">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b1222;font-family:Inter,'Segoe UI',Arial,sans-serif;color:#f8fafc"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#0f172a;border:1px solid #1f2a44;border-radius:18px;overflow:hidden">
 <tr><td style="padding:26px 32px 18px;border-bottom:3px solid #00c795;background:linear-gradient(135deg,#0f172a 60%,#0b3b33)">
   <img src="${sitio}/marca/logo-40yrd-marca.png" alt="40 YRD" height="44" style="display:block">
   <div style="font-size:10px;letter-spacing:.22em;color:#94a3b8;margin-top:6px">COMBINE ANALYTICS · MÉXICO</div>
 </td></tr>
 <tr><td style="padding:28px 32px 6px">
   <div style="display:inline-block;background:rgba(0,199,149,.15);color:#00c795;font-size:11px;font-weight:800;letter-spacing:.16em;padding:5px 10px;border-radius:999px">📋 TU GRUPO PARA EL COMBINE</div>
   <h1 style="margin:16px 0 4px;font-size:32px;line-height:1.05;font-style:italic;font-weight:900">${esc(corto.toUpperCase())}, ESTÁS ASIGNADO EN EL<br><span style="color:#00c795">GRUPO ${esc(para.grupo === SIN_GRUPO ? "—" : para.grupo)}</span></h1>
   <p style="margin:12px 0 0;color:#cbd5e1;font-size:15px;line-height:1.55"><b style="color:#f8fafc">${esc(d.combine)}</b> · ${esc(f)}${hora ? ` · inicio ${hora}` : ""}<br>${esc(d.sede)}, ${esc(d.ciudad)}</p>
 </td></tr>
 <tr><td style="padding:16px 32px 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#1e293b;border:1px solid #334155;border-radius:14px"><tr>
   <td style="padding:14px 16px;font-size:14px;color:#e2e8f0;line-height:1.6">⏰ Llega ${llegada ? `a las <b>${llegada}</b> (30 min antes)` : "30 minutos antes"} para registrarte.<br>🚩 Al llegar, busca la lona de tu grupo.<br>🎒 Trae ropa deportiva, cleats y agua.</td>
 </tr></table></td></tr>
 <tr><td style="padding:16px 32px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#111c33;border:1px solid #00c795;border-radius:14px"><tr>
   <td style="padding:16px 18px"><div style="font-size:10px;letter-spacing:.16em;color:#94a3b8">FOLIO DE INSCRIPCIÓN</div><div style="font-size:30px;font-weight:900;font-style:italic;color:#f8fafc">#${String(para.folio).padStart(2, "0")}</div><div style="font-size:14px;color:#cbd5e1">${esc(para.nombre)}</div></td>
   <td style="padding:16px 18px;text-align:right;vertical-align:middle"><div style="font-size:10px;letter-spacing:.16em;color:#94a3b8">TU GRUPO</div><div style="font-size:40px;font-weight:900;font-style:italic;color:#00c795;line-height:1.1">${esc(para.grupo === SIN_GRUPO ? "—" : para.grupo)}</div></td>
 </tr></table></td></tr>
 <tr><td style="padding:0 32px 8px">
  <div style="font-size:12px;letter-spacing:.16em;color:#00c795;font-weight:800">💡 LLEGA EN TU MEJOR VERSIÓN</div>
  <ul style="margin:10px 0 0;padding-left:20px;color:#e2e8f0;font-size:14px;line-height:1.6">
   <li>El Combine se gana desde la víspera: acuéstate temprano.</li>
   <li>Toma agua durante todo el día anterior y la mañana del evento.</li>
   <li>Tu cuerpo necesita energía: no llegues en ayunas.</li>
   <li>Quédate con lo que ya conoces; el día del Combine no es para probar comida, suplementos o bebidas nuevas.</li>
   <li>Da todo en cada prueba <b style="color:#00c795">y disfruta la experiencia.</b></li>
  </ul>
 </td></tr>
 <tr><td style="padding:12px 32px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #334155;border-radius:12px;overflow:hidden;font-size:13px;line-height:1.5;color:#e2e8f0">
  <tr><td colspan="2" style="padding:10px 14px;background:#1e293b;font-weight:800;letter-spacing:.12em;font-size:11px;color:#94a3b8">TU PLAN DE ENERGÍA</td></tr>
  <tr><td style="padding:9px 14px;border-top:1px solid #334155;width:130px;font-weight:800;color:#f8fafc">🌙 La noche anterior</td><td style="padding:9px 14px;border-top:1px solid #334155">Una cena normal que combine pasta, arroz o tortilla con pollo, carne, pescado o huevo. Agua como siempre y a dormir temprano.</td></tr>
  <tr><td style="padding:9px 14px;border-top:1px solid #334155;font-weight:800;color:#f8fafc">🍳 En la mañana<br><span style="font-weight:400;color:#94a3b8;font-size:11px">unas 3 horas antes</span></td><td style="padding:9px 14px;border-top:1px solid #334155">Un desayuno que ya acostumbres, por ejemplo: huevo con pan o tortilla y fruta, avena con plátano, o yogurt con cereal y fruta.</td></tr>
  <tr><td style="padding:9px 14px;border-top:1px solid #334155;font-weight:800;color:#f8fafc">⚡ Antes de empezar<br><span style="font-weight:400;color:#94a3b8;font-size:11px">solo si te da hambre</span></td><td style="padding:9px 14px;border-top:1px solid #334155">Algo ligero y rápido: un plátano o una barrita.</td></tr>
  <tr><td style="padding:9px 14px;border-top:1px solid #334155;font-weight:800;color:#f8fafc">🏈 Entre pruebas</td><td style="padding:9px 14px;border-top:1px solid #334155">Sorbos de agua; si hace calor o sudas mucho, suero o bebida con electrolitos. Si hay espera larga, fruta o una barrita. Guarda energía: descansa entre estaciones.</td></tr>
 </table></td></tr>
 <tr><td style="padding:22px 32px 26px;border-top:1px solid #1f2a44">
   <p style="margin:0;color:#94a3b8;font-size:12px;line-height:1.6">Dudas: <a href="mailto:contacto@40yrd.mx" style="color:#00c795">contacto@40yrd.mx</a>.<br>Recibes este correo porque estás inscrito en un Combine de 40 YRD. Este buzón no recibe respuestas.</p>
 </td></tr>
</table></td></tr></table></body></html>`;
}

/** Envía a cada inscrito pagado (correo del Pre-registro y del tutor si es distinto). */
export async function enviarListaGrupos(combineId: string) {
  const sb = supabaseAdmin();
  const [{ data: c }, { data: ins }] = await Promise.all([
    sb.from("combines").select("nombre, sede, ciudad, fecha, hora_inicio").eq("id", combineId).single(),
    sb.from("inscripciones").select("folio_atleta, grupo, atletas(nombre_completo, correo, tutor_correo)").eq("combine_id", combineId).eq("estado_pago", "Pagado"),
  ]);
  if (!c) return { enviados: 0, errores: 0 };
  const filas = (ins ?? []).map((i) => {
    const a = i.atletas as unknown as { nombre_completo: string; correo: string; tutor_correo: string | null };
    return { fila: { folio: i.folio_atleta as number, nombre: a.nombre_completo, grupo: (i.grupo as string | null) ?? SIN_GRUPO }, para: [a.correo, a.tutor_correo] };
  });
  const datos: DatosGrupos = { combine: c.nombre, sede: c.sede, ciudad: c.ciudad, fecha: c.fecha, hora: c.hora_inicio, lista: filas.map((x) => x.fila) };
  let enviados = 0, errores = 0;
  for (const { fila, para } of filas) {
    const destinos = [...new Set(para.filter((x): x is string => !!x && x.includes("@")).map((x) => x.trim().toLowerCase()))];
    if (!destinos.length) { errores++; continue; }
    if (await enviarCorreo(destinos, `📋 Tu grupo para el ${c.nombre}: ${fila.grupo}`, htmlGrupos(datos, fila))) enviados++;
    else errores++;
    await new Promise((r) => setTimeout(r, 600)); // límite de envío del proveedor
  }
  return { enviados, errores };
}
