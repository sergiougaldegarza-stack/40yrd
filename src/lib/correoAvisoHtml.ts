/**
 * Correo "Aviso de nuevo Combine" (M11 2.2, Checo 2026-12-16). Sin dependencias del servidor
 * para poder probarlo y sacar vistas previas. Dos versiones:
 *  - "repite": atletas que ya vivieron un Combine (postventa: mejora tus marcas).
 *  - "primero": Pre-registros que aún no hacen su primer Combine (aparta tu lugar).
 */
export type TipoAviso = "repite" | "primero";

export interface DatosAviso {
  tipo: TipoAviso;
  nombre: string;
  combine: { nombre: string; ciudad: string; sede: string; fecha: string; hora_inicio: string | null; cierra: string; cupo: number | null };
  /** Precio que le toca a este atleta (ya con descuento de equipo sede, si aplica). */
  monto: number;
  descuento: boolean;
  /** Solo "repite": su mejor puntuación publicada. */
  mejor?: { puntuacion: number; estrellas: number; combine: string } | null;
}

const esc = (t: string) => t.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
const dinero = (n: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n);
const fechaLarga = (f: string) => {
  const t = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${f}T12:00:00Z`));
  return t.charAt(0).toUpperCase() + t.slice(1).replace(",", "");
};
const fechaCorta = (f: string) => new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${f}T12:00:00Z`)).replace(".", "");
const primerNombre = (n: string) => n.trim().split(/\s+/)[0] ?? n;

export function asuntoAviso(d: Pick<DatosAviso, "tipo" | "combine">) {
  return d.tipo === "repite"
    ? `🔁 Nuevo Combine en ${d.combine.ciudad} · ${fechaCorta(d.combine.fecha)} · Mejora tus marcas`
    : `📣 Ya hay Combine en ${d.combine.ciudad} · ${fechaCorta(d.combine.fecha)} · Aparta tu lugar`;
}

export function htmlAviso(d: DatosAviso, sitio: string) {
  const c = d.combine;
  const corto = primerNombre(d.nombre).toUpperCase();
  const repite = d.tipo === "repite";
  const fila = (icono: string, etiqueta: string, valor: string) =>
    `<tr><td style="color:#94a3b8;padding:3px 14px 3px 0;white-space:nowrap;vertical-align:top">${icono} ${etiqueta}</td><td style="font-weight:700">${valor}</td></tr>`;
  const estrellas = (n: number) => "★".repeat(n) + `<span style="color:#334155">${"★".repeat(Math.max(0, 5 - n))}</span>`;

  const insignia = repite
    ? `<div style="display:inline-block;background:rgba(0,199,149,.15);color:#00c795;font-size:11px;font-weight:800;letter-spacing:.16em;padding:5px 10px;border-radius:999px">🔁 NUEVO COMBINE · ${esc(c.ciudad.toUpperCase())}</div>`
    : `<div style="display:inline-block;background:rgba(245,197,66,.15);color:#f5c542;font-size:11px;font-weight:800;letter-spacing:.16em;padding:5px 10px;border-radius:999px">📣 YA HAY COMBINE EN ${esc(c.ciudad.toUpperCase())}</div>`;
  const titulo = repite
    ? `¡VUELVE A MEDIRTE,<br><span style="color:#00c795">${esc(corto)}!</span>`
    : `¡APARTA TU LUGAR,<br><span style="color:#00c795">${esc(corto)}!</span>`;
  const intro = repite
    ? `Ya hay nuevo Combine en <b style="color:#f8fafc">${esc(c.ciudad)}</b>. Es tu oportunidad de <b style="color:#f8fafc">mejorar tus marcas</b>, ganar Cascos Dorados por cada récord personal y subir en el TOP 25.`
    : `Ya tienes tu Pre-registro en 40 YRD. Ahora vive tu <b style="color:#f8fafc">primer Combine</b>: mídete contra el estándar de la NFL y obtén tu puntuación, tus estrellas y tu Talent Card.`;

  const reto = repite && d.mejor
    ? `<tr><td style="padding:22px 32px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,rgba(0,199,149,.14),rgba(245,197,66,.10));border:1px solid rgba(0,199,149,.4);border-radius:14px"><tr>
        <td style="padding:16px 20px"><div style="font-size:10px;letter-spacing:.16em;color:#94a3b8">TU MEJOR PUNTUACIÓN</div><div style="font-size:36px;font-weight:900;font-style:italic;color:#00c795;line-height:1.1">${d.mejor.puntuacion.toFixed(1)}</div><div style="font-size:12px;color:#94a3b8">${esc(d.mejor.combine)}</div></td>
        <td style="padding:16px 20px;text-align:right;vertical-align:middle"><div style="font-size:24px;color:#f5c542;letter-spacing:2px">${estrellas(d.mejor.estrellas)}</div><div style="font-size:15px;font-weight:900;font-style:italic;margin-top:6px">¿LA SUPERAS?</div></td>
      </tr></table></td></tr>`
    : "";

  const precio = `${dinero(d.monto)} MXN${d.descuento ? ` <span style="color:#94a3b8;font-weight:400">(precio equipo sede)</span>` : ""}`;
  const evento = `<tr><td style="padding:18px 32px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#1e293b;border:1px solid #334155;border-radius:14px"><tr><td style="padding:18px 20px">
      <div style="font-size:10px;letter-spacing:.16em;color:#94a3b8">EL COMBINE</div>
      <div style="font-size:17px;font-weight:800;margin-top:2px">${esc(c.nombre)}</div>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:12px;font-size:14px">
        ${fila("📅", "Fecha", esc(fechaLarga(c.fecha)))}
        ${c.hora_inicio ? fila("⏰", "Inicio", `${esc(c.hora_inicio.slice(0, 5))} h`) : ""}
        ${fila("📍", "Sede", esc(`${c.sede}, ${c.ciudad}`))}
        ${fila("💲", "Precio", precio)}
        ${fila("🗓", "Inscríbete", `antes del ${esc(fechaLarga(c.cierra).toLowerCase())}`)}
      </table>
    </td></tr></table></td></tr>`;

  const formasPago = `<tr><td style="padding:14px 32px 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td width="33%" style="padding-right:6px"><div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px;text-align:center"><div style="font-size:22px">💳</div><div style="font-size:12px;font-weight:700;margin-top:2px">Tarjeta</div></div></td>
      <td width="33%" style="padding:0 3px"><div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px;text-align:center"><div style="font-size:22px">🏪</div><div style="font-size:12px;font-weight:700;margin-top:2px">Efectivo en OXXO</div></div></td>
      <td width="33%" style="padding-left:6px"><div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px;text-align:center"><div style="font-size:22px">🏦</div><div style="font-size:12px;font-weight:700;margin-top:2px">Transferencia</div></div></td>
    </tr></table></td></tr>`;

  const cupo = `<tr><td style="padding:14px 32px 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:rgba(245,197,66,.1);border:1px solid rgba(245,197,66,.45);border-radius:12px"><tr><td style="padding:12px 16px;font-size:14px;color:#fde68a"><b>⚡ Cupo limitado${c.cupo ? `: ${c.cupo} lugares` : ""}.</b> <span style="color:#e2e8f0">Tu lugar queda apartado al pagar. No hay inscripciones el mismo día del evento.</span></td></tr></table></td></tr>`;

  const pruebas = repite ? "" : `<tr><td style="padding:18px 32px 4px">
      <div style="font-size:12px;letter-spacing:.16em;color:#00c795;font-weight:800">LAS PRUEBAS</div>
      <div style="margin-top:8px;font-size:13px;color:#cbd5e1;line-height:1.8">⚡ 10 yrd y 40 yrd Dash &nbsp;·&nbsp; 〰 20 yrd Shuttle &nbsp;·&nbsp; 🔺 3 Cone Drill &nbsp;·&nbsp; 🔥 Vertical y Broad Jump &nbsp;·&nbsp; 🏋 Bench Press &nbsp;·&nbsp; 🏈 Position Drills</div>
    </td></tr>`;

  const boton = repite ? "INSCRIBIRME" : "PAGAR MI LUGAR";
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#0b1222">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b1222;font-family:Inter,'Segoe UI',Arial,sans-serif;color:#f8fafc"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#0f172a;border:1px solid #1f2a44;border-radius:18px;overflow:hidden">
 <tr><td style="padding:26px 32px 18px;border-bottom:3px solid #00c795;background:linear-gradient(135deg,#0f172a 60%,#0b3b33)">
   <img src="${sitio}/marca/logo-40yrd-marca.png" alt="40 YRD" height="44" style="display:block">
   <div style="font-size:10px;letter-spacing:.22em;color:#94a3b8;margin-top:6px">COMBINE ANALYTICS · MÉXICO</div>
 </td></tr>
 <tr><td style="padding:30px 32px 8px">
   ${insignia}
   <h1 style="margin:16px 0 4px;font-size:34px;line-height:1.05;font-style:italic;font-weight:900">${titulo}</h1>
   <p style="margin:12px 0 0;color:#cbd5e1;font-size:15px;line-height:1.55">${intro}</p>
 </td></tr>
 ${reto}
 ${evento}
 ${cupo}
 ${repite ? "" : formasPago}
 ${pruebas}
 <tr><td align="center" style="padding:24px 32px 8px">
   <a href="${sitio}/mi-perfil" style="display:inline-block;background:#00c795;color:#0f172a;font-weight:900;font-size:15px;padding:14px 26px;border-radius:10px;text-decoration:none;letter-spacing:.02em">${boton}</a>
   <div style="margin-top:10px;color:#94a3b8;font-size:12px">Entra con tu CURP o pasaporte y tu contraseña.</div>
 </td></tr>
 <tr><td style="padding:22px 32px 26px;border-top:1px solid #1f2a44">
   <p style="margin:0;color:#94a3b8;font-size:12px;line-height:1.6">Dudas: <a href="mailto:contacto@40yrd.mx" style="color:#00c795">contacto@40yrd.mx</a>. Este buzón no recibe respuestas.<br>Recibes este correo porque en tu Pre-registro aceptaste recibir avisos de próximos Combines. Si ya no quieres recibirlos, escríbenos a contacto@40yrd.mx.</p>
 </td></tr>
</table></td></tr></table></body></html>`;
}

/** A quién le toca cada versión. Quien ya está inscrito en este Combine no recibe aviso. */
export function tipoAvisoPara(a: { evaluacionesPublicadas: number; yaInscrito: boolean; aceptaAvisos: boolean; activo: boolean }): TipoAviso | null {
  if (!a.activo || !a.aceptaAvisos || a.yaInscrito) return null;
  return a.evaluacionesPublicadas > 0 ? "repite" : "primero";
}
