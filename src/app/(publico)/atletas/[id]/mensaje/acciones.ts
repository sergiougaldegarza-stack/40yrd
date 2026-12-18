"use server";
import { requiereRol } from "@/lib/auth";
import { auditar } from "@/lib/auditoria";
import { enviarCorreo, plantillaCorreo, urlSitio } from "@/lib/correo";
import { supabaseAdmin, supabasePublico } from "@/lib/supabase/server";
import { aceptoReglasCoach } from "@/lib/reglasCoach";

export type EstadoMensaje = { error?: string; ok?: string } | undefined;
const LIMITE_DIARIO = 50;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Mensaje de Coach a atleta (M9): llega al correo del Pre-registro; el coach no ve ese correo. */
export async function enviarMensaje(_: EstadoMensaje, form: FormData): Promise<EstadoMensaje> {
  const u = await requiereRol("coach", "admin_general");
  if (!(await aceptoReglasCoach(u))) return { error: "Primero acepta las Reglas para Coaches en Coach Data." };
  const atletaId = String(form.get("atleta_id") ?? "");
  const texto = String(form.get("texto") ?? "").trim();
  const contacto = String(form.get("contacto") ?? "").trim() || null;
  if (texto.length < 10) return { error: "Escribe un mensaje de al menos 10 caracteres." };
  if (texto.length > 1500) return { error: "El mensaje puede tener hasta 1,500 caracteres." };
  if (contacto && contacto.length > 200) return { error: "Los datos de contacto pueden tener hasta 200 caracteres." };

  const sb = supabaseAdmin();
  const { data: pub } = await supabasePublico().from("v_atletas_publicos").select("id, nombre_completo").eq("id", atletaId).maybeSingle();
  if (!pub) return { error: "Solo puedes escribir a atletas con perfil público." };
  const desde = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await sb.from("mensajes_coach").select("id", { count: "exact", head: true }).eq("remitente_id", u.id).gte("creado_en", desde);
  if ((count ?? 0) >= LIMITE_DIARIO) return { error: `Llegaste al límite de ${LIMITE_DIARIO} mensajes en 24 horas. Intenta más tarde.` };

  const [{ data: atleta }, { data: coach }] = await Promise.all([
    sb.from("atletas").select("correo, tipo_correo, tutor_nombre").eq("id", atletaId).single(),
    sb.from("coaches").select("nombre, puesto, organizacion").eq("usuario_id", u.id).maybeSingle(),
  ]);
  if (!atleta?.correo) return { error: "Este atleta no tiene un correo registrado." };
  const quien = coach ? `${coach.nombre} (${coach.puesto} · ${coach.organizacion})` : `${u.nombre} (Administrador de 40 YRD)`;
  const esTutor = atleta.tipo_correo !== "Atleta";

  const { data: msg, error } = await sb.from("mensajes_coach").insert({ remitente_id: u.id, atleta_id: atletaId, texto, contacto }).select("id").single();
  if (error || !msg) return { error: "No se pudo guardar el mensaje. Intenta de nuevo." };

  const cuerpo = `${esTutor ? `Le escribimos como padre, madre o tutor de <b>${esc(pub.nombre_completo)}</b>. ` : ""}<b>${esc(quien)}</b> vio el perfil de <b>${esc(pub.nombre_completo)}</b> en 40 YRD y le envió este mensaje:</p>
    <div style="background:#0f172a;border-left:3px solid #00c795;border-radius:6px;padding:12px 14px;margin:12px 0;color:#f8fafc;white-space:pre-wrap">${esc(texto)}</div>
    ${contacto ? `<p style="color:#cbd5e1;line-height:1.5"><b>Cómo contactar al coach:</b> ${esc(contacto)}</p>` : ""}
    <p style="color:#94a3b8;font-size:12px;line-height:1.5">40 YRD no comparte tu correo con el coach. Si quieres responder, usa los datos de contacto que dejó. No respondas a este correo.`;
  const ok = await enviarCorreo(atleta.correo, `Mensaje de un Coach sobre ${pub.nombre_completo} · 40 YRD`,
    plantillaCorreo("Tienes un mensaje de un Coach", cuerpo, { texto: "Ver perfil en 40 YRD", url: `${urlSitio()}/atletas/${atletaId}` }));
  await sb.from("mensajes_coach").update({ correo_enviado: ok }).eq("id", msg.id);
  await auditar({ usuario_id: u.id, accion: "mensaje_coach", tabla: "mensajes_coach", registro_id: String(msg.id), despues: { atleta_id: atletaId, correo_enviado: ok } });
  if (!ok) return { error: "Guardamos el mensaje, pero el correo no salió. Avísale al Administrador." };
  return { ok: `Mensaje enviado. Le llegó por correo a ${esTutor ? "su padre, madre o tutor" : "el atleta"}.` };
}
