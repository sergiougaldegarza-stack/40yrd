"use server";
import { revalidatePath } from "next/cache";
import { requiereRol } from "@/lib/auth";
import { auditar } from "@/lib/auditoria";
import { enviarCorreo, plantillaCorreo, urlSitio } from "@/lib/correo";
import { supabaseAdmin } from "@/lib/supabase/server";

export type EstadoRevision = { error?: string; ok?: string } | undefined;

/** Aprobar o rechazar una solicitud de Coach (solo Admin General). Avisa al coach por correo. */
export async function revisarCoach(_: EstadoRevision, form: FormData): Promise<EstadoRevision> {
  const u = await requiereRol("admin_general");
  const id = String(form.get("usuario_id") ?? "");
  const decision = String(form.get("decision") ?? "");
  const motivo = String(form.get("motivo") ?? "").trim().slice(0, 300) || null;
  if (decision !== "aprobar" && decision !== "rechazar") return { error: "Decisión no válida." };
  if (decision === "rechazar" && !motivo) return { error: "Escribe el motivo del rechazo; se le envía al coach." };
  const sb = supabaseAdmin();
  const { data: c } = await sb.from("coaches").select("nombre, correo, usuarios(estado, rol)").eq("usuario_id", id).maybeSingle();
  const usr = c?.usuarios as unknown as { estado: string; rol: string } | null;
  if (!c || usr?.rol !== "coach") return { error: "No encontramos la solicitud." };
  const estado = decision === "aprobar" ? "activo" : "rechazado";
  await sb.from("usuarios").update({ estado }).eq("id", id);
  await sb.from("coaches").update({ revisado_por: u.id, revisado_en: new Date().toISOString(), motivo_rechazo: decision === "rechazar" ? motivo : null }).eq("usuario_id", id);
  await sb.from("cambios_estado_cuenta").insert({ usuario_id: id, estado_anterior: usr.estado, estado_nuevo: estado, motivo, responsable_id: u.id });
  await auditar({ usuario_id: u.id, accion: decision === "aprobar" ? "aprobar_coach" : "rechazar_coach", tabla: "coaches", registro_id: id, antes: { estado: usr.estado }, despues: { estado }, motivo: motivo ?? undefined });

  const nombre = c.nombre.split(" ")[0];
  if (decision === "aprobar")
    await enviarCorreo(c.correo, "Tu acceso de Coach en 40 YRD está aprobado",
      plantillaCorreo(`¡Bienvenido, ${nombre}!`, "Verificamos tu credencial y tu acceso como Coach ya está activo. Entra con tu correo y contraseña para descargar los resultados de cada Combine en Coach Data.",
        { texto: "Entrar a 40 YRD", url: `${urlSitio()}/entrar` }));
  else
    await enviarCorreo(c.correo, "Tu solicitud de Coach en 40 YRD",
      plantillaCorreo(`Hola, ${nombre}`, `No pudimos aprobar tu solicitud de acceso como Coach. Motivo: ${motivo!.replace(/[<>]/g, "")}. Si crees que es un error, responde a contacto@40yrd.mx.`));
  revalidatePath("/admin/coaches");
  return { ok: decision === "aprobar" ? `${c.nombre} quedó aprobado.` : `Solicitud de ${c.nombre} rechazada.` };
}
