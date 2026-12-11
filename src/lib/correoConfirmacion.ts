import "server-only";
import { enviarCorreo, urlSitio } from "@/lib/correo";
import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * Correo de confirmación de inscripción (diseño aprobado por Checo 2026-12-11).
 * Sale una sola vez cuando el pago queda "Pagado" (al inscribir o al cambiar el pago);
 * el Admin puede reenviarlo. Va al correo registrado y, si es distinto, también al del tutor.
 */
const esc = (t: string) => t.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

type Datos = {
  c: { nombre: string; folio: string; sede: string; ciudad: string; fecha: string; hora_inicio: string | null };
  a: { nombre_completo: string; posicion_principal: string; equipo: string | null };
  folio_atleta: number;
};

export function htmlConfirmacion({ c, a, folio_atleta }: Datos, sitio = urlSitio()) {
  const nombreCorto = a.nombre_completo.trim().split(/\s+/)[0] ?? a.nombre_completo;
  const posicion = a.posicion_principal.replace("OL_", "OL ");
  const equipo = a.equipo;
  const f = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${c.fecha}T12:00:00Z`));
  const fechaLarga = f.charAt(0).toUpperCase() + f.slice(1).replace(",", "");
  const folio3 = String(folio_atleta).padStart(3, "0");
  const codigoQR = `${c.folio}-${folio3}`;
  const filaHora = c.hora_inicio
    ? `<tr><td style="color:#94a3b8;padding:3px 14px 3px 0;white-space:nowrap;vertical-align:top">⏰ Inicio</td><td style="font-weight:700">${esc(c.hora_inicio.slice(0, 5))} h <span style="color:#94a3b8;font-weight:400">(llega 30 min antes)</span></td></tr>`
    : "";
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#0b1222">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b1222;font-family:Inter,'Segoe UI',Arial,sans-serif;color:#f8fafc"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#0f172a;border:1px solid #1f2a44;border-radius:18px;overflow:hidden">
 <tr><td style="padding:26px 32px 18px;border-bottom:3px solid #00c795;background:linear-gradient(135deg,#0f172a 60%,#0b3b33)">
   <img src="${sitio}/marca/logo-40yrd-marca.png" alt="40 YRD" height="44" style="display:block">
   <div style="font-size:10px;letter-spacing:.22em;color:#94a3b8;margin-top:6px">COMBINE ANALYTICS · MÉXICO</div>
 </td></tr>
 <tr><td style="padding:30px 32px 8px">
   <div style="display:inline-block;background:rgba(0,199,149,.15);color:#00c795;font-size:11px;font-weight:800;letter-spacing:.16em;padding:5px 10px;border-radius:999px">✓ INSCRIPCIÓN CONFIRMADA · PAGO RECIBIDO</div>
   <h1 style="margin:16px 0 4px;font-size:34px;line-height:1.05;font-style:italic;font-weight:900;letter-spacing:-.01em">¡ESTÁS DENTRO,<br><span style="color:#00c795">${esc(nombreCorto.toUpperCase())}!</span></h1>
   <p style="margin:12px 0 0;color:#cbd5e1;font-size:15px;line-height:1.55">Tu lugar en el <b style="color:#f8fafc">${esc(c.nombre)}</b> está apartado. Llega listo para medirte contra el estándar de la NFL.</p>
 </td></tr>
 <tr><td style="padding:22px 32px 6px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#1e293b;border:1px solid #334155;border-radius:14px">
   <tr>
    <td style="padding:18px 20px;vertical-align:top">
      <div style="font-size:10px;letter-spacing:.16em;color:#94a3b8">ATLETA</div>
      <div style="font-size:17px;font-weight:800;margin-top:2px">${esc(a.nombre_completo)}</div>
      <div style="margin-top:6px"><span style="background:#00c795;color:#0f172a;font-weight:900;font-size:12px;padding:2px 8px;border-radius:4px">${esc(posicion)}</span> <span style="color:#cbd5e1;font-size:13px;font-weight:600">${esc((equipo ?? "").toUpperCase())}</span></div>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:16px;font-size:14px">
       <tr><td style="color:#94a3b8;padding:3px 14px 3px 0;white-space:nowrap;vertical-align:top">📅 Fecha</td><td style="font-weight:700">${esc(fechaLarga)}</td></tr>
       ${filaHora}
       <tr><td style="color:#94a3b8;padding:3px 14px 3px 0;white-space:nowrap;vertical-align:top">📍 Sede</td><td style="font-weight:700">${esc(c.sede + ", " + c.ciudad)}</td></tr>
       <tr><td style="color:#94a3b8;padding:3px 14px 3px 0;white-space:nowrap;vertical-align:top">#️⃣ Folio</td><td style="font-weight:700">${esc(c.folio)} · ${folio3}</td></tr>
      </table>
    </td>
    <td style="padding:18px 20px 18px 0;vertical-align:top;text-align:center;width:150px">
      <img src="${sitio}/qr/${encodeURIComponent(codigoQR)}" alt="${esc(codigoQR)}" width="130" height="130" style="display:block;border-radius:10px;border:4px solid #fff;margin:0 auto">
      <div style="font-size:11px;color:#94a3b8;margin-top:8px;line-height:1.3">Muestra este código<br>en el registro</div>
    </td>
   </tr>
  </table>
 </td></tr>
 <tr><td style="padding:14px 32px 4px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:rgba(245,197,66,.1);border:1px solid rgba(245,197,66,.45);border-radius:12px"><tr><td style="padding:12px 16px;font-size:14px;color:#fde68a"><b>⏱ Llega 30 minutos antes.</b> <span style="color:#e2e8f0">Confirmamos tu registro y tomamos tus medidas en una carpa cerrada, con tu papá, mamá o tutor presente.</span></td></tr></table>
 </td></tr>
 <tr><td style="padding:18px 32px 4px">
   <div style="font-size:12px;letter-spacing:.16em;color:#00c795;font-weight:800">QUÉ LLEVAR</div>
   <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px"><tr>
    <td width="33%" style="padding-right:6px"><div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:12px;text-align:center"><div style="font-size:24px">👕</div><div style="font-size:13px;font-weight:700;margin-top:4px">Ropa deportiva</div></div></td>
    <td width="33%" style="padding:0 3px"><div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:12px;text-align:center"><div style="font-size:24px">👟</div><div style="font-size:13px;font-weight:700;margin-top:4px">Cleats</div></div></td>
    <td width="33%" style="padding-left:6px"><div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:12px;text-align:center"><div style="font-size:24px">💧</div><div style="font-size:13px;font-weight:700;margin-top:4px">Agua</div></div></td>
   </tr></table>
 </td></tr>
 <tr><td style="padding:18px 32px 4px">
   <div style="font-size:12px;letter-spacing:.16em;color:#00c795;font-weight:800">TUS PRUEBAS</div>
   <div style="margin-top:8px;font-size:13px;color:#cbd5e1;line-height:1.8">⚡ 10 y 40 yardas &nbsp;·&nbsp; 〰 Shuttle y 3 conos &nbsp;·&nbsp; 🔥 Salto vertical y de longitud &nbsp;·&nbsp; 🏋 Bench Press &nbsp;·&nbsp; 🏈 Position Drills</div>
 </td></tr>
 <tr><td align="center" style="padding:24px 32px 8px">
   <a href="${sitio}/pruebas" style="display:inline-block;background:#00c795;color:#0f172a;font-weight:900;font-size:15px;padding:14px 26px;border-radius:10px;text-decoration:none;letter-spacing:.02em">CONOCE LAS PRUEBAS</a>
   <div style="margin-top:10px"><a href="${sitio}" style="color:#94a3b8;font-size:13px">Ir a 40yrd.mx</a></div>
 </td></tr>
 <tr><td style="padding:22px 32px 26px;border-top:1px solid #1f2a44;margin-top:16px">
   <p style="margin:0;color:#94a3b8;font-size:12px;line-height:1.6">Cancelaciones con al menos 1 semana de anticipación: reembolso del 50%. Dudas: <a href="mailto:contacto@40yrd.mx" style="color:#00c795">contacto@40yrd.mx</a>.<br>Recibes este correo porque te inscribiste en un Combine de 40 YRD. Este buzón no recibe respuestas.</p>
 </td></tr>
</table></td></tr></table></body></html>`;
}

/** Envía la confirmación si el pago está "Pagado". Con forzar=true se reenvía aunque ya se haya mandado. */
export async function enviarConfirmacionInscripcion(inscripcionId: string, forzar = false): Promise<"enviado" | "ya_enviado" | "sin_pago" | "error"> {
  const sb = supabaseAdmin();
  const { data: i } = await sb
    .from("inscripciones")
    .select("id, folio_atleta, estado_pago, confirmacion_enviada_en, combines(nombre, folio, sede, ciudad, fecha, hora_inicio), atletas(nombre_completo, posicion_principal, correo, tutor_correo, equipos(nombre))")
    .eq("id", inscripcionId)
    .maybeSingle();
  if (!i) return "error";
  if (i.estado_pago !== "Pagado") return "sin_pago";
  if (i.confirmacion_enviada_en && !forzar) return "ya_enviado";
  const c = i.combines as unknown as Datos["c"];
  const at = i.atletas as unknown as { nombre_completo: string; posicion_principal: string; correo: string; tutor_correo: string | null; equipos: { nombre: string } | null };
  const para = [...new Set([at.correo, at.tutor_correo].filter((x): x is string => !!x && x.includes("@")).map((x) => x.trim().toLowerCase()))];
  if (para.length === 0) return "error";
  const html = htmlConfirmacion({ c, a: { nombre_completo: at.nombre_completo, posicion_principal: at.posicion_principal, equipo: at.equipos?.nombre ?? null }, folio_atleta: i.folio_atleta });
  const ok = await enviarCorreo(para, `¡Estás dentro! Inscripción confirmada · ${c.nombre}`, html);
  if (!ok) return "error";
  await sb.from("inscripciones").update({ confirmacion_enviada_en: new Date().toISOString() }).eq("id", i.id);
  return "enviado";
}
