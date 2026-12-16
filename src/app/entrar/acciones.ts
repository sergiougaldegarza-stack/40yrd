"use server";
import { redirect } from "next/navigation";
import { correoInternoAtleta } from "@/lib/auth";
import { auditar } from "@/lib/auditoria";
import { frenoActivo, pareceBot } from "@/lib/freno";
import { enviarCorreo, plantillaCorreo, urlSitio } from "@/lib/correo";
import { supabaseAdmin, supabaseServidor } from "@/lib/supabase/server";

export type Estado = { error?: string; ok?: string } | undefined;
const ERROR_GENERICO = "El usuario o la contraseña no son correctos";

const correoDeAcceso = (usuario: string) =>
  usuario.includes("@") ? usuario.trim().toLowerCase() : correoInternoAtleta(usuario);

export async function entrar(_: Estado, form: FormData): Promise<Estado> {
  const usuario = String(form.get("usuario") ?? "").trim();
  const contrasena = String(form.get("contrasena") ?? "");
  if (!usuario || !contrasena) return { error: ERROR_GENERICO };
  const sb = await supabaseServidor();
  const { data, error } = await sb.auth.signInWithPassword({ email: correoDeAcceso(usuario), password: contrasena });
  if (error || !data.user) {
    await auditar({ accion: "inicio_sesion_fallido", registro_id: usuario.slice(0, 60), resultado: error?.code ?? "error" });
    if (error?.code === "email_not_confirmed")
      return { error: "Primero confirma tu correo con el enlace que te enviamos." };
    return { error: ERROR_GENERICO };
  }
  const { data: u } = await sb.from("usuarios").select("rol, estado, debe_cambiar_contrasena").eq("id", data.user.id).single();
  if (!u || u.estado !== "activo") {
    await sb.auth.signOut();
    const estados: Record<string, string> = {
      pendiente: "Tu cuenta está pendiente de aprobación.",
      rechazado: "Tu solicitud fue rechazada.",
      suspendido: "Tu cuenta está suspendida. Escríbenos para revisarla.",
      desactivado: "Tu cuenta está desactivada.",
    };
    return { error: estados[u?.estado ?? ""] ?? ERROR_GENERICO };
  }
  await auditar({ usuario_id: data.user.id, accion: "inicio_sesion" });
  if (u.debe_cambiar_contrasena) redirect("/cambiar-contrasena");
  redirect(u.rol === "atleta" ? "/mi-perfil" : u.rol === "coach" ? "/coach-data" : "/");
}

export async function salir() {
  const sb = await supabaseServidor();
  const { data } = await sb.auth.getUser();
  await sb.auth.signOut({ scope: "local" });
  if (data.user) await auditar({ usuario_id: data.user.id, accion: "cierre_sesion" });
  redirect("/");
}

export async function recuperar(_: Estado, form: FormData): Promise<Estado> {
  const usuario = String(form.get("usuario") ?? "").trim();
  const neutro = { ok: "Si existe una cuenta asociada, recibirás instrucciones para recuperar el acceso." };
  if (!usuario || pareceBot(form)) return neutro;
  // Máximo 5 solicitudes por hora desde una conexión, para que nadie llene de correos la bandeja de otra persona.
  if (await frenoActivo("recuperacion_intento", 5, 60)) return neutro;
  await auditar({ accion: "recuperacion_intento", registro_id: usuario.slice(0, 60) });
  const admin = supabaseAdmin();
  const email = correoDeAcceso(usuario);
  const { data } = await admin.auth.admin.generateLink({ type: "recovery", email });
  if (!data?.user) return neutro;
  const { data: u } = await admin.from("usuarios").select("correo_contacto").eq("id", data.user.id).single();
  // Y máximo 3 correos por hora a una misma cuenta.
  const desde = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await admin.from("auditoria").select("id", { count: "exact", head: true }).eq("accion", "recuperacion_solicitada").eq("usuario_id", data.user.id).gte("creado_en", desde);
  if ((count ?? 0) >= 3) return neutro;
  if (u?.correo_contacto) {
    const url = `${urlSitio()}/auth/confirmar?token_hash=${data.properties.hashed_token}&type=recovery`;
    await enviarCorreo(u.correo_contacto, "Recupera tu acceso a 40 YRD",
      plantillaCorreo("Recupera tu acceso", "Recibimos una solicitud para cambiar tu contraseña. El enlace es de un solo uso y vence pronto.", { texto: "Cambiar contraseña", url }));
    await auditar({ usuario_id: data.user.id, accion: "recuperacion_solicitada" });
  }
  return neutro;
}

export async function cambiarContrasena(_: Estado, form: FormData): Promise<Estado> {
  const nueva = String(form.get("nueva") ?? "");
  const confirma = String(form.get("confirma") ?? "");
  if (nueva.length < 10 || !/[a-zA-Z]/.test(nueva) || !/\d/.test(nueva))
    return { error: "La contraseña debe tener al menos 10 caracteres, con letras y números." };
  if (nueva !== confirma) return { error: "Las contraseñas no coinciden." };
  const sb = await supabaseServidor();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/entrar");
  const { error } = await sb.auth.updateUser({ password: nueva });
  if (error) return { error: "No se pudo cambiar la contraseña. Usa una distinta a la anterior." };
  await sb.auth.signOut({ scope: "others" }); // cierra las demás sesiones
  await supabaseAdmin().from("usuarios").update({ debe_cambiar_contrasena: false }).eq("id", data.user.id);
  await auditar({ usuario_id: data.user.id, accion: "cambio_contrasena" });
  redirect("/entrar/redirigir");
}
