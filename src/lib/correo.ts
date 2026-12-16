import "server-only";

/**
 * Envío de correos (confirmación, recuperación, avisos).
 * Usa Resend si existe RESEND_API_KEY; si no, lo escribe en el registro del
 * servidor (útil mientras se configura el dominio).
 */
export async function enviarCorreo(para: string | string[], asunto: string, html: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`[correo sin enviar] Para: ${para} · ${asunto}\n${html}`);
    return false;
  }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.CORREO_REMITENTE ?? "40 YRD <onboarding@resend.dev>", to: Array.isArray(para) ? para : [para], subject: asunto, html }),
  });
  if (!r.ok) console.error("No se pudo enviar el correo", r.status, await r.text());
  return r.ok;
}

export function plantillaCorreo(titulo: string, texto: string, boton?: { texto: string; url: string }) {
  return `<div style="font-family:Inter,Arial,sans-serif;background:#0f172a;color:#f8fafc;padding:32px">
  <div style="max-width:520px;margin:auto;background:#1e293b;border:1px solid #334155;border-radius:10px;padding:28px">
    <p style="font-size:24px;font-weight:800;margin:0 0 16px"><span style="color:#00c795">40</span> YRD</p>
    <h1 style="font-size:18px;margin:0 0 12px">${titulo}</h1>
    <p style="color:#cbd5e1;line-height:1.5">${texto}</p>
    ${boton ? `<p style="margin:24px 0"><a href="${boton.url}" style="background:#00c795;color:#0f172a;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700">${boton.texto}</a></p><p style="color:#94a3b8;font-size:12px">Si el botón no funciona, copia este enlace: ${boton.url}</p>` : ""}
  </div></div>`;
}

export const urlSitio = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * Envío masivo (avisos a todos los registrados): usa el envío por lotes de Resend,
 * hasta 100 correos por llamada. Devuelve cuántos correos aceptó Resend.
 */
export async function enviarLote(correos: { para: string[]; asunto: string; html: string }[]): Promise<number> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    for (const c of correos) console.log(`[correo sin enviar] Para: ${c.para} · ${c.asunto}`);
    return 0;
  }
  const from = process.env.CORREO_REMITENTE ?? "40 YRD <onboarding@resend.dev>";
  let aceptados = 0;
  for (let i = 0; i < correos.length; i += 100) {
    const lote = correos.slice(i, i + 100).map((c) => ({ from, to: c.para, subject: c.asunto, html: c.html }));
    const r = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(lote),
    });
    if (r.ok) aceptados += lote.length;
    else console.error("No se pudo enviar el lote de correos", r.status, await r.text());
    if (i + 100 < correos.length) await new Promise((ok) => setTimeout(ok, 600)); // límite de Resend por segundo
  }
  return aceptados;
}
