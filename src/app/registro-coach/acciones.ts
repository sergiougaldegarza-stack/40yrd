"use server";
import { TEXTO_CASILLA_COACH, VERSION_LEGAL } from "@/lib/documentoLegal";
import { auditar } from "@/lib/auditoria";
import { frenoActivo, pareceBot } from "@/lib/freno";
import { enviarCorreo, plantillaCorreo, urlSitio } from "@/lib/correo";
import { supabaseAdmin } from "@/lib/supabase/server";
import { esquemaCoach } from "@/lib/validacion";

export type EstadoCoach = { errores?: Record<string, string>; error?: string; ok?: boolean; correo?: string } | undefined;

const TIPOS_CREDENCIAL: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Registro de Coach (Checo 2026-12-14): queda Pendiente hasta que el Admin General lo aprueba. */
export async function registrarCoach(_: EstadoCoach, form: FormData): Promise<EstadoCoach> {
  if (pareceBot(form)) return { error: "No pudimos enviar el formulario. Espera unos segundos e intenta de nuevo." };
  if (await frenoActivo("registro_coach", 5, 60)) return { error: "Se hicieron muchos registros desde esta conexión. Intenta de nuevo en una hora." };
  const r = esquemaCoach.safeParse(Object.fromEntries(form.entries()));
  if (!r.success) {
    const errores: Record<string, string> = {};
    for (const i of r.error.issues) errores[String(i.path[0])] ??= i.message;
    return { errores };
  }
  const d = r.data;
  const archivo = form.get("credencial");
  if (!(archivo instanceof File) || archivo.size === 0) return { errores: { credencial: "Sube tu credencial" } };
  const ext = TIPOS_CREDENCIAL[archivo.type];
  if (!ext) return { errores: { credencial: "Sube una foto (JPG, PNG, WEBP) o un PDF" } };
  if (archivo.size > 5 * 1024 * 1024) return { errores: { credencial: "El archivo pesa más de 5 MB" } };

  const admin = supabaseAdmin();
  const { data: creado, error: errAuth } = await admin.auth.admin.createUser({ email: d.correo, password: d.contrasena, email_confirm: false });
  if (errAuth || !creado.user) {
    if (errAuth?.code === "email_exists") return { errores: { correo: "Ya hay una cuenta con este correo. Si es tuya, inicia sesión o recupera tu contraseña." } };
    return { error: "No pudimos crear tu cuenta. Intenta de nuevo en unos minutos." };
  }
  const uid = creado.user.id;
  const path = `${uid}/credencial-${Date.now()}.${ext}`;
  const { error: eArchivo } = await admin.storage.from("credenciales").upload(path, archivo, { contentType: archivo.type });
  const { error: e1 } = eArchivo ? { error: eArchivo } : await admin.from("usuarios").insert({ id: uid, rol: "coach", estado: "pendiente", nombre: d.nombre, correo_contacto: d.correo });
  const { error: e2 } = e1 ? { error: e1 } : await admin.from("coaches").insert({
    usuario_id: uid, nombre: d.nombre, correo: d.correo, pais: d.pais, ciudad: d.ciudad,
    organizacion: d.organizacion, puesto: d.puesto, credencial_path: path, consentimiento_version: VERSION_LEGAL,
  });
  if (eArchivo || e1 || e2) {
    console.error(eArchivo, e1, e2);
    await admin.from("usuarios").delete().eq("id", uid);
    await admin.storage.from("credenciales").remove([path]);
    await admin.auth.admin.deleteUser(uid);
    return { error: "No pudimos guardar tu solicitud. Revisa tus datos e intenta de nuevo." };
  }
  await auditar({ usuario_id: uid, accion: "registro_coach", tabla: "coaches", registro_id: uid });
  // Una sola casilla (Checo 2026-12-18): al registrarse acepta todo el documento, incluidas las Reglas para Coaches.
  const { error: eReglas } = await admin.from("aceptaciones_reglas_coach").insert({ usuario_id: uid, version: VERSION_LEGAL, texto: TEXTO_CASILLA_COACH });
  if (eReglas) console.error(eReglas);
  else await auditar({ usuario_id: uid, accion: "acepta_reglas_coach", tabla: "aceptaciones_reglas_coach", registro_id: uid, despues: { version: VERSION_LEGAL, en: "registro" } });

  // Verificación por correo (Checo 2026-12-14): enlace de un solo uso al correo registrado
  const { data: link } = await admin.auth.admin.generateLink({ type: "magiclink", email: d.correo });
  const url = link?.properties?.hashed_token ? `${urlSitio()}/auth/confirmar?token_hash=${link.properties.hashed_token}&type=magiclink` : `${urlSitio()}/entrar`;
  await enviarCorreo(d.correo, "Confirma tu correo · Solicitud de Coach en 40 YRD",
    plantillaCorreo(`Hola, ${d.nombre.split(" ")[0]}`,
      "Recibimos tu solicitud de acceso como Coach. Confirma tu correo con el botón; después verificamos tu credencial y te avisamos en cuanto quede aprobada.",
      { texto: "Confirmar correo", url }));
  // Aviso al Admin General
  const { data: generales } = await admin.from("usuarios").select("correo_contacto").eq("rol", "admin_general").eq("estado", "activo");
  const para = (generales ?? []).map((g) => g.correo_contacto).filter(Boolean);
  if (para.length)
    await enviarCorreo(para, "Nueva solicitud de Coach en 40 YRD",
      plantillaCorreo("Nueva solicitud de Coach", `<b>${d.nombre}</b> (${d.puesto} · ${d.organizacion}) pidió acceso como Coach. Revisa su credencial para aprobarlo o rechazarlo.`,
        { texto: "Revisar solicitud", url: `${urlSitio()}/admin/coaches` }));
  return { ok: true, correo: d.correo };
}
