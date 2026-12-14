import "server-only";
import { enviarCorreo, urlSitio } from "@/lib/correo";
import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * Correo "Resultados Oficiales" (Checo 2026-12-14): sale al Publicar, una vez por atleta,
 * al correo del Pre-registro (y al del tutor si es distinto). Mismo estilo que el de confirmación.
 */
export const INSTAGRAM_40YRD = "@40yrd.mx"; // confirmados por Checo 2026-12-14
export const TIKTOK_40YRD = "@40.yrd";

const esc = (t: string) => t.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

export interface DatosResultados {
  nombre: string; atletaId: string; combine: string; ciudad: string; fecha: string;
  puntuacion: number | null; estrellas: number | null;
}

export function htmlResultados(d: DatosResultados, sitio = urlSitio()) {
  const corto = d.nombre.trim().split(/\s+/)[0] ?? d.nombre;
  const f = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d.fecha}T12:00:00Z`));
  const estrellas = d.estrellas ? "★".repeat(d.estrellas) + `<span style="color:#334155">${"★".repeat(5 - d.estrellas)}</span>` : "";
  const perfil = `${sitio}/atletas/${d.atletaId}`;
  const marcador = d.puntuacion != null
    ? `<tr><td style="padding:22px 32px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#1e293b;border:1px solid #334155;border-radius:14px"><tr>
        <td style="padding:18px 20px"><div style="font-size:10px;letter-spacing:.16em;color:#94a3b8">PUNTUACIÓN 40 YRD</div><div style="font-size:40px;font-weight:900;font-style:italic;color:#00c795;line-height:1.1">${d.puntuacion.toFixed(1)}</div></td>
        <td style="padding:18px 20px;text-align:right;vertical-align:middle"><div style="font-size:26px;color:#f5c542;letter-spacing:2px">${estrellas}</div><div style="font-size:12px;color:#94a3b8;margin-top:4px">${esc(d.combine)}</div></td>
      </tr></table></td></tr>`
    : "";
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#0b1222">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b1222;font-family:Inter,'Segoe UI',Arial,sans-serif;color:#f8fafc"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#0f172a;border:1px solid #1f2a44;border-radius:18px;overflow:hidden">
 <tr><td style="padding:26px 32px 18px;border-bottom:3px solid #00c795;background:linear-gradient(135deg,#0f172a 60%,#0b3b33)">
   <img src="${sitio}/marca/logo-40yrd-marca.png" alt="40 YRD" height="44" style="display:block">
   <div style="font-size:10px;letter-spacing:.22em;color:#94a3b8;margin-top:6px">COMBINE ANALYTICS · MÉXICO</div>
 </td></tr>
 <tr><td style="padding:30px 32px 8px">
   <div style="display:inline-block;background:rgba(245,197,66,.15);color:#f5c542;font-size:11px;font-weight:800;letter-spacing:.16em;padding:5px 10px;border-radius:999px">🏆 RESULTADOS OFICIALES</div>
   <h1 style="margin:16px 0 4px;font-size:34px;line-height:1.05;font-style:italic;font-weight:900">¡YA ESTÁN TUS<br><span style="color:#00c795">RESULTADOS, ${esc(corto.toUpperCase())}!</span></h1>
   <p style="margin:12px 0 0;color:#cbd5e1;font-size:15px;line-height:1.55">Los resultados oficiales del <b style="color:#f8fafc">${esc(d.combine)}</b> (${esc(d.ciudad)}, ${esc(f)}) ya están publicados en tu perfil de 40 YRD: tus marcas, tu puntuación, tus estrellas y tu Talent Card.</p>
 </td></tr>
 ${marcador}
 <tr><td align="center" style="padding:22px 32px 6px">
   <a href="${perfil}" style="display:inline-block;background:#00c795;color:#0f172a;font-weight:900;font-size:15px;padding:14px 26px;border-radius:10px;text-decoration:none;letter-spacing:.02em">VER MIS RESULTADOS</a>
 </td></tr>
 <tr><td style="padding:18px 32px 4px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,rgba(0,199,149,.14),rgba(245,197,66,.10));border:1px solid rgba(0,199,149,.4);border-radius:14px"><tr><td style="padding:16px 18px">
   <div style="font-size:12px;letter-spacing:.16em;color:#00c795;font-weight:800">📲 COMPÁRTELO EN TUS REDES</div>
   <p style="margin:8px 0 0;font-size:14px;color:#e2e8f0;line-height:1.55">Descarga tu Talent Card desde tu perfil y súbela a tus redes. Etiquétanos en Instagram <b>${INSTAGRAM_40YRD}</b> o en TikTok <b>${TIKTOK_40YRD}</b> y usa <b>#40YRD</b> para que la comunidad vea tu trabajo.</p>
  </td></tr></table>
 </td></tr>
 <tr><td style="padding:22px 32px 26px;border-top:1px solid #1f2a44">
   <p style="margin:0;color:#94a3b8;font-size:12px;line-height:1.6">Los tiempos y marcas del día del Combine son oficiales. Dudas: <a href="mailto:contacto@40yrd.mx" style="color:#00c795">contacto@40yrd.mx</a>.<br>Recibes este correo porque participaste en un Combine de 40 YRD. Este buzón no recibe respuestas.</p>
 </td></tr>
</table></td></tr></table></body></html>`;
}

/** Envía el correo a los atletas de un Combine cuyas evaluaciones se acaban de publicar. */
export async function enviarResultadosOficiales(evaluacionIds: string[]) {
  if (!evaluacionIds.length) return { enviados: 0, errores: 0 };
  const sb = supabaseAdmin();
  const { data } = await sb.from("evaluaciones")
    .select("id, atleta_id, puntuacion, estrellas, completa, resultados_correo_en, combines(nombre, ciudad, fecha), atletas(nombre_completo, correo, tutor_correo)")
    .in("id", evaluacionIds).eq("estado", "publicada").is("resultados_correo_en", null);
  let enviados = 0, errores = 0;
  for (const ev of data ?? []) {
    const c = ev.combines as unknown as { nombre: string; ciudad: string; fecha: string };
    const a = ev.atletas as unknown as { nombre_completo: string; correo: string; tutor_correo: string | null };
    const para = [...new Set([a.correo, a.tutor_correo].filter((x): x is string => !!x && x.includes("@")).map((x) => x.trim().toLowerCase()))];
    if (!para.length) { errores++; continue; }
    const html = htmlResultados({ nombre: a.nombre_completo, atletaId: ev.atleta_id, combine: c.nombre, ciudad: c.ciudad, fecha: c.fecha, puntuacion: ev.completa ? Number(ev.puntuacion) : null, estrellas: ev.completa ? ev.estrellas : null });
    if (await enviarCorreo(para, `🏆 Resultados oficiales · ${c.nombre}`, html)) {
      enviados++;
      await sb.from("evaluaciones").update({ resultados_correo_en: new Date().toISOString() }).eq("id", ev.id);
    } else errores++;
  }
  return { enviados, errores };
}
