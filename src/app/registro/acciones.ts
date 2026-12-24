"use server";
import { VERSION_LEGAL } from "@/lib/documentoLegal";
import { validarLigaEquipo } from "@/lib/ligas";
import { correoInternoAtleta } from "@/lib/auth";
import { auditar } from "@/lib/auditoria";
import { frenoActivo, pareceBot } from "@/lib/freno";
import { enviarCorreo, plantillaCorreo, urlSitio } from "@/lib/correo";
import { supabaseAdmin } from "@/lib/supabase/server";
import { esquemaPreregistro } from "@/lib/validacion";
import { normalizarHighlights } from "@/lib/highlights";
import { mpConfigurado, paseDePago } from "@/lib/mercadoPago";
import { transferenciaConfigurada } from "@/lib/transferencia";
import { combinesParaAtleta, guiaPlayeras, type OpcionCombine } from "@/lib/inscripcionEnLinea";
import type { GuiaPlayeras } from "@/lib/playeras";

export type EstadoRegistro = { errores?: Record<string, string>; error?: string; ok?: boolean; correo?: string; pase?: string; combines?: OpcionCombine[]; guia?: GuiaPlayeras | null; mp?: boolean; transf?: boolean } | undefined;


export async function preRegistrar(_: EstadoRegistro, form: FormData): Promise<EstadoRegistro> {
  // Frenos contra bots: trampa invisible + tiempo mínimo, y máximo de registros por conexión (un coach puede registrar a su equipo).
  if (pareceBot(form)) return { error: "No pudimos enviar el formulario. Espera unos segundos e intenta de nuevo." };
  if (await frenoActivo("pre_registro", 15, 60)) return { error: "Se hicieron muchos registros desde esta conexión. Intenta de nuevo en una hora o escríbenos a contacto@40yrd.mx." };
  const crudo: Record<string, FormDataEntryValue> = Object.fromEntries(form.entries());
  // Un solo consentimiento integral (Checo, 2026-12-09): cubre todos los permisos.
  if (crudo.acepta_todo === "on")
    for (const k of ["acepta_terminos", "acepta_aviso", "acepta_imagen", "acepta_coaches", "acepta_comunicaciones"]) crudo[k] = "on";
  const r = esquemaPreregistro.safeParse(crudo);
  if (!r.success) {
    const errores: Record<string, string> = {};
    for (const i of r.error.issues) errores[String(i.path[0])] ??= i.message;
    return { errores };
  }
  const d = r.data;
  // Highlights opcional: nunca frena el registro si va vacío (Checo 2026-12-14)
  const hl = normalizarHighlights(d.highlights_url);
  if ("error" in hl) return { errores: { highlights_url: hl.error } };
  const admin = supabaseAdmin();

  const { data: existe } = await admin.from("atletas").select("id").eq("numero_documento", d.numero_documento).maybeSingle();
  if (existe) return { errores: { numero_documento: "Ya existe un registro con este documento. Si es tuyo, recupera tu contraseña." } };

  // Equipo nuevo: queda pendiente de aprobación del Administrador
  let equipo_id = d.equipo_id ? Number(d.equipo_id) : null;
  const errLiga = await validarLigaEquipo(admin, Number(d.liga_id), d.categoria_id ? Number(d.categoria_id) : null, equipo_id);
  if (errLiga) return { errores: { [errLiga.includes("equipo") ? "equipo_id" : "liga_id"]: errLiga } };
  if (!equipo_id && d.equipo_nuevo) {
    const nombre = d.equipo_nuevo.toUpperCase();
    const { data: eq } = await admin.from("equipos").select("id").eq("liga_id", d.liga_id).ilike("nombre", nombre).maybeSingle();
    equipo_id = eq?.id ?? (await admin.from("equipos").insert({ liga_id: d.liga_id, nombre, aprobado: false }).select("id").single()).data?.id ?? null;
  }

  const email = correoInternoAtleta(d.numero_documento);
  const { data: creado, error: errAuth } = await admin.auth.admin.createUser({ email, password: d.contrasena, email_confirm: false });
  if (errAuth || !creado.user) return { error: "No pudimos crear tu cuenta. Intenta de nuevo en unos minutos." };
  const uid = creado.user.id;

  const tutor = d.tipo_correo !== "Atleta";
  const { error: e1 } = await admin.from("usuarios").insert({ id: uid, rol: "atleta", estado: "activo", nombre: d.nombre_completo, correo_contacto: d.correo });
  const { data: atleta, error: e2 } = await admin.from("atletas").insert({
    usuario_id: uid,
    nombre_completo: d.nombre_completo,
    tipo_documento: d.tipo_documento,
    numero_documento: d.numero_documento,
    fecha_nacimiento: d.fecha_nacimiento,
    pais: d.pais,
    ciudad: d.ciudad ?? null,
    highlights_url: hl.url,
    liga_id: d.liga_id,
    categoria_id: d.categoria_id ?? null,
    equipo_id,
    posicion_principal: d.posicion_principal,
    posicion_secundaria: d.posicion_secundaria ?? null,
    correo: d.correo,
    tipo_correo: d.tipo_correo,
    tutor_nombre: tutor ? d.tutor_nombre : null,
    tutor_relacion: tutor ? d.tutor_relacion : null,
    tutor_curp: tutor ? d.tutor_curp?.toUpperCase() ?? null : null,
    tutor_correo: tutor ? d.correo : null,
  }).select("id").single();
  if (e1 || e2 || !atleta) {
    console.error(e1, e2);
    return { error: "No pudimos guardar tu Pre-registro. Revisa tus datos e intenta de nuevo." };
  }

  const otorga = tutor ? d.tutor_nombre! : d.nombre_completo;
  const relacion = tutor ? d.tutor_relacion! : "Titular";
  const tipos = [
    ["terminos", true], ["aviso_privacidad", true],
    ["uso_imagen", !!d.acepta_imagen], ["compartir_coaches", !!d.acepta_coaches], ["comunicaciones", !!d.acepta_comunicaciones],
    ...(tutor ? [["autorizacion_tutor", true] as const] : []),
  ] as const;
  await admin.from("consentimientos").insert(
    tipos.filter(([, si]) => si).map(([tipo]) => ({ atleta_id: atleta.id, tipo, version: VERSION_LEGAL, otorgado_por: otorga, relacion })),
  );

  // Confirmación de correo: enlace de un solo uso enviado al correo registrado
  const { data: link } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (link?.properties?.hashed_token) {
    const url = `${urlSitio()}/auth/confirmar?token_hash=${link.properties.hashed_token}&type=magiclink`;
    await enviarCorreo(d.correo, "Confirma tu Pre-registro en 40 YRD",
      plantillaCorreo(`Hola, ${tutor ? d.tutor_nombre : d.nombre_completo.split(" ")[0]}`,
        `Recibimos el Pre-registro de <b>${d.nombre_completo}</b>. Confirma el correo para activar la cuenta. Para entrar se usa el documento (${d.tipo_documento}) y la contraseña elegida.`,
        { texto: "Confirmar correo", url }));
  }
  await auditar({ usuario_id: uid, accion: "pre_registro", tabla: "atletas", registro_id: atleta.id });
  // Al terminar se ofrece pagar de una vez un Combine abierto (pase firmado de 2 horas, aún sin sesión).
  const mp = mpConfigurado(), transf = transferenciaConfigurada();
  const combines = mp || transf ? await combinesParaAtleta(atleta.id) : [];
  return { ok: true, correo: d.correo, combines, guia: combines.length ? await guiaPlayeras() : null, mp, transf, pase: combines.length ? paseDePago(atleta.id) : undefined };
}
