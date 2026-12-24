"use server";
import { SELECT_CONSENTIMIENTO, tieneConsentimiento } from "@/lib/consentimiento";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requiereRol } from "@/lib/auth";
import { auditar } from "@/lib/auditoria";
import { leerPlantilla } from "@/lib/plantilla";
import { hojaDePosicion, leerFormatoDrills, resumenDrills } from "@/lib/positionDrills";
import { filaDesdeEvaluacion, guardarFila, mapaEstandares, recalcularPorDrills, type ResultadoCarga } from "@/lib/evaluaciones";
import { parseIntento } from "@/lib/scoring";
import { supabaseAdmin } from "@/lib/supabase/server";
import { enviarCorreo, plantillaCorreo, urlSitio } from "@/lib/correo";
import { enviarConfirmacionInscripcion } from "@/lib/correoConfirmacion";
import { enviarResultadosOficiales } from "@/lib/correoResultados";
import { CLAVE_VALIDA, claveDebil, normalizarClave } from "@/lib/fieldRecord";
import { hoyMx } from "@/lib/fechaMx";
import { TALLAS, esTalla } from "@/lib/playeras";
import { generarGrupos, type ConfigGrupos } from "@/lib/fieldGrupos";
import { enviarListaGrupos } from "@/lib/correoGrupos";
import { enviarAvisoCombine, enviarPruebaAviso } from "@/lib/correoAvisoCombine";
import { normalizarHighlights } from "@/lib/highlights";
import { leerListaSede } from "@/lib/precioInscripcion";

export type EstadoAccion = { error?: string; ok?: string; filas?: ResultadoCarga[] } | undefined;

// ------------------------------------------------------------ Combines
export async function crearCombine(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const u = await requiereRol("admin_general");
  const g = (k: string) => String(form.get(k) ?? "").trim() || null;
  if (!g("folio") || !g("nombre") || !g("ciudad") || !g("sede") || !g("fecha")) return { error: "Folio, nombre, ciudad, sede y fecha son obligatorios." };
  const sb = supabaseAdmin();
  const { data, error } = await sb.from("combines").insert({
    folio: g("folio")!.toUpperCase(), nombre: g("nombre"), tipo: g("tipo") ?? "Propio", ciudad: g("ciudad"), sede: g("sede"),
    fecha: g("fecha"), hora_inicio: g("hora_inicio"), cupo: g("cupo") ? Number(g("cupo")) : null, precio: g("precio") ? Number(g("precio")) : null,
    invita: g("invita"), admin_combine_id: g("admin_combine_id"), publicado: form.get("publicado") === "on", creado_por: u.id,
  }).select("id").single();
  if (error) return { error: error.code === "23505" ? "Ya existe un Combine con ese folio." : "No se pudo crear el Combine." };
  await auditar({ usuario_id: u.id, accion: "crear_combine", tabla: "combines", registro_id: data.id });
  redirect(`/admin/combines/${data.id}`);
}

export async function inscribir(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const u = await requiereRol("admin_general", "admin_combine");
  const combineId = String(form.get("combine_id"));
  const doc = String(form.get("documento") ?? "").trim().toUpperCase();
  const pago = String(form.get("pago") ?? "Pendiente");
  const sb = supabaseAdmin();
  const { data: a } = await sb.from("atletas").select("id, nombre_completo").eq("numero_documento", doc).maybeSingle();
  if (!a) return { error: "No hay ningún atleta con ese documento. Primero debe hacer su Pre-registro." };
  const { data: max } = await sb.from("inscripciones").select("folio_atleta").eq("combine_id", combineId).order("folio_atleta", { ascending: false }).limit(1).maybeSingle();
  const { data: nueva, error } = await sb.from("inscripciones").insert({ combine_id: combineId, atleta_id: a.id, folio_atleta: (max?.folio_atleta ?? 0) + 1, estado_pago: pago }).select("id").single();
  if (error) return { error: error.code === "23505" ? "Ese atleta ya está inscrito." : "No se pudo inscribir." };
  await auditar({ usuario_id: u.id, accion: "inscribir", tabla: "inscripciones", registro_id: `${combineId}/${a.id}` });
  // Pago ya confirmado: sale el correo de confirmación.
  const envio = pago === "Pagado" ? await enviarConfirmacionInscripcion(nueva.id) : null;
  revalidatePath(`/admin/combines/${combineId}`);
  return { ok: `${a.nombre_completo} inscrito.${envio === "enviado" ? " Se le envió el correo de confirmación." : envio === "error" ? " No se pudo enviar el correo de confirmación." : ""}` };
}

export async function cambiarPago(form: FormData) {
  const u = await requiereRol("admin_general", "admin_combine");
  const id = String(form.get("inscripcion_id"));
  const pago = String(form.get("pago"));
  const sb = supabaseAdmin();
  const { data } = await sb.from("inscripciones").update({ estado_pago: pago }).eq("id", id).select("combine_id").single();
  await auditar({ usuario_id: u.id, accion: "cambiar_pago", tabla: "inscripciones", registro_id: id, despues: { pago } });
  // Al quedar "Pagado" sale el correo de confirmación (una sola vez).
  if (pago === "Pagado") await enviarConfirmacionInscripcion(id);
  if (data) revalidatePath(`/admin/combines/${data.combine_id}`);
}

export async function reenviarConfirmacion(form: FormData) {
  const u = await requiereRol("admin_general", "admin_combine");
  const id = String(form.get("inscripcion_id"));
  const r = await enviarConfirmacionInscripcion(id, true);
  await auditar({ usuario_id: u.id, accion: "reenviar_confirmacion", tabla: "inscripciones", registro_id: id, despues: { resultado: r } });
  const { data } = await supabaseAdmin().from("inscripciones").select("combine_id").eq("id", id).single();
  if (data) revalidatePath(`/admin/combines/${data.combine_id}`);
}

// ------------------------------------------------------------ Carga de la plantilla
export async function cargarPlantilla(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const u = await requiereRol("admin_general", "admin_combine");
  const combineId = String(form.get("combine_id"));
  const archivo = form.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) return { error: "Elige el archivo de la plantilla (.xlsx)." };
  if (archivo.size > 5 * 1024 * 1024) return { error: "El archivo pesa más de 5 MB." };
  let leida;
  try {
    leida = await leerPlantilla(await archivo.arrayBuffer());
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo leer el archivo." };
  }
  const sb = supabaseAdmin();
  const { data: combine } = await sb.from("combines").select("folio").eq("id", combineId).single();
  const folioArchivo = leida.datosCombine["Folio del Combine"];
  if (folioArchivo && combine && folioArchivo.toUpperCase() !== combine.folio)
    return { error: `La plantilla es del Combine ${folioArchivo}, no de ${combine.folio}.` };
  if (leida.filas.length === 0) return { error: "La plantilla no tiene atletas capturados." };

  const conteo = new Map<string, number>();
  leida.filas.forEach((f) => conteo.set(f.numero_documento, (conteo.get(f.numero_documento) ?? 0) + 1));
  const duplicados = new Set([...conteo].filter(([, n]) => n > 1).map(([d]) => d));
  const estandares = await mapaEstandares(sb);
  const filas: ResultadoCarga[] = [];
  for (const f of leida.filas) filas.push(await guardarFila(sb, combineId, f, u.id, estandares, duplicados));
  await auditar({ usuario_id: u.id, accion: "carga_plantilla", tabla: "combines", registro_id: combineId, despues: { filas: filas.length, archivo: archivo.name } });
  revalidatePath(`/admin/combines/${combineId}`);
  const revisar = filas.filter((f) => f.estado === "REVISAR").length;
  const g = filas.filter((f) => f.guardada).length;
  return { filas, ok: `${g} ${g === 1 ? "evaluación guardada" : "evaluaciones guardadas"} en Borrador${revisar ? `; ${revisar} ${revisar === 1 ? "fila" : "filas"} en REVISAR` : ""}.` };
}

// ------------------------------------------------------------ Corrección en pantalla (Borrador)
export async function corregirEvaluacion(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const u = await requiereRol("admin_general", "admin_combine");
  const id = String(form.get("evaluacion_id"));
  const sb = supabaseAdmin();
  const actual = await filaDesdeEvaluacion(sb, id);
  if (!actual) return { error: "No existe la evaluación." };
  const { data: ev } = await sb.from("evaluaciones").select("estado, cargada_en").eq("id", id).single();
  if (ev?.estado !== "borrador") return { error: "Solo se corrige una evaluación en Borrador." };
  const f = actual.fila;
  const n = (k: string) => { const v = parseIntento(form.get(k)); return typeof v === "number" ? v : null; };
  const i = (k: string) => parseIntento(form.get(k));
  Object.assign(f, {
    posicion: String(form.get("posicion") || f.posicion),
    estatura_pies: n("estatura_pies"), estatura_pulg: n("estatura_pulg"), estatura_fracc: n("estatura_fracc") ?? 0,
    peso: n("peso"), brazo: n("brazo"), mano: n("mano"), wingspan: n("wingspan"),
    observaciones: String(form.get("observaciones") ?? "") || null,
    motivo_sd: String(form.get("motivo_sd") ?? "") || null,
  });
  for (const c of Object.keys(f.intentos) as (keyof typeof f.intentos)[]) f.intentos[c] = [i(`${c}_1`), i(`${c}_2`)];
  f.bench = [{ carga: i("bench_carga_1"), reps: i("bench_reps_1") }, { carga: i("bench_carga_2"), reps: i("bench_reps_2") }];
  const confirmados = form.getAll("confirmar").map(String);
  const antes = actual.fila;
  const r = await guardarFila(sb, actual.combineId, f, u.id, await mapaEstandares(sb), new Set(), confirmados);
  await sb.from("evaluaciones").update({ evaluador: String(form.get("evaluador") ?? "") || null }).eq("id", id);
  await auditar({ usuario_id: u.id, accion: "corregir_evaluacion", tabla: "evaluaciones", registro_id: id, antes, despues: f });
  revalidatePath(`/admin/evaluaciones/${id}`);
  return { ok: `Guardado. Estado: ${r.estado}.`, filas: [r] };
}

// ------------------------------------------------------------ Enviar y publicar
export async function enviarAPublicacion(form: FormData) {
  const u = await requiereRol("admin_general", "admin_combine");
  const combineId = String(form.get("combine_id"));
  const sb = supabaseAdmin();
  const { data: evs } = await sb.from("evaluaciones").select("id, estado_captura, completa").eq("combine_id", combineId).eq("estado", "borrador");
  const listas = (evs ?? []).filter((e) => e.estado_captura !== "REVISAR" && e.completa);
  if ((evs ?? []).some((e) => e.estado_captura === "REVISAR")) redirect(`/admin/combines/${combineId}?aviso=revisar`);
  if (listas.length) {
    await sb.from("evaluaciones").update({ estado: "enviada", enviada_por: u.id, enviada_en: new Date().toISOString() }).in("id", listas.map((e) => e.id));
    await auditar({ usuario_id: u.id, accion: "enviar_a_publicacion", tabla: "combines", registro_id: combineId, despues: { evaluaciones: listas.length } });
  }
  revalidatePath(`/admin/combines/${combineId}`);
  redirect(`/admin/combines/${combineId}?aviso=enviadas&n=${listas.length}`);
}

export async function publicar(form: FormData) {
  const u = await requiereRol("admin_general");
  const combineId = String(form.get("combine_id"));
  const ids = form.getAll("evaluacion_id").map(String);
  const sb = supabaseAdmin();
  let q = sb.from("evaluaciones").select(`id, atleta_id, atletas(correo, nombre_completo, consentimiento_path, ${SELECT_CONSENTIMIENTO})`).eq("combine_id", combineId).eq("estado", "enviada");
  if (ids.length) q = q.in("id", ids);
  const { data: evs } = await q;
  if (evs?.length) {
    await sb.from("evaluaciones").update({ estado: "publicada", publicada_por: u.id, publicada_en: new Date().toISOString() }).in("id", evs.map((e) => e.id));
    // Talent Card: guarda quién entró al TOP 25 con este Combine (registro permanente).
    const { data: nuevosTop } = await sb.rpc("registrar_top25");
    await auditar({ usuario_id: u.id, accion: "publicar", tabla: "combines", registro_id: combineId, despues: { evaluaciones: evs.length, nuevos_top25: nuevosTop ?? 0 } });
    // Correo "Resultados Oficiales" (Checo 2026-12-14): solo a quien tiene consentimiento (perfil público).
    const conConsentimiento = evs.filter((e) => { const a = e.atletas as unknown as Parameters<typeof tieneConsentimiento>[0] | null; return !!a && tieneConsentimiento(a); });
    await enviarResultadosOficiales(conConsentimiento.map((e) => e.id));
  }
  revalidatePath("/", "layout");
  redirect(`/admin/combines/${combineId}?aviso=publicadas&n=${evs?.length ?? 0}`);
}

// ------------------------------------------------------------ Atletas
export async function cargarConsentimiento(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const u = await requiereRol("admin_general", "admin_combine");
  const atletaId = String(form.get("atleta_id"));
  const archivo = form.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) return { error: "Elige la hoja escaneada (PDF o foto)." };
  const ext = archivo.type === "application/pdf" ? "pdf" : archivo.type === "image/png" ? "png" : "jpg";
  const ruta = `${atletaId}/${Date.now()}.${ext}`;
  const sb = supabaseAdmin();
  const { error } = await sb.storage.from("consentimientos").upload(ruta, archivo, { contentType: archivo.type });
  if (error) return { error: "No se pudo subir el archivo: " + error.message };
  await sb.from("atletas").update({ consentimiento_path: ruta, consentimiento_cargado_en: new Date().toISOString(), consentimiento_cargado_por: u.id }).eq("id", atletaId);
  await auditar({ usuario_id: u.id, accion: "carga_consentimiento", tabla: "atletas", registro_id: atletaId });
  revalidatePath(`/admin/atletas/${atletaId}`);
  return { ok: "Hoja de consentimiento cargada." };
}

export async function cambiarActivo(form: FormData) {
  const u = await requiereRol("admin_general");
  const id = String(form.get("atleta_id"));
  const activo = form.get("activo") === "1";
  const sb = supabaseAdmin();
  const { data: a } = await sb.from("atletas").update({ activo }).eq("id", id).select("usuario_id").single();
  if (a?.usuario_id) await sb.from("usuarios").update({ estado: activo ? "activo" : "desactivado" }).eq("id", a.usuario_id);
  await auditar({ usuario_id: u.id, accion: activo ? "reactivar_atleta" : "desactivar_atleta", tabla: "atletas", registro_id: id, motivo: String(form.get("motivo") ?? "") });
  revalidatePath(`/admin/atletas/${id}`);
}

/** Highlights: el Admin General puede cambiar o quitar el link (por ejemplo, uno inapropiado). */
export async function guardarHighlightsAdmin(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const u = await requiereRol("admin_general");
  const id = String(form.get("atleta_id"));
  const hl = form.get("quitar") ? { url: null } : normalizarHighlights(form.get("highlights_url"));
  if ("error" in hl) return { error: hl.error };
  const { error } = await supabaseAdmin().from("atletas").update({ highlights_url: hl.url }).eq("id", id);
  if (error) return { error: "No se pudo guardar el link." };
  await auditar({ usuario_id: u.id, accion: hl.url ? "guardar_highlights" : "quitar_highlights", tabla: "atletas", registro_id: id });
  revalidatePath(`/admin/atletas/${id}`);
  revalidatePath(`/atletas/${id}`);
  return { ok: hl.url ? "Link guardado." : "Link quitado." };
}

export async function aprobarEquipo(form: FormData) {
  const u = await requiereRol("admin_general", "admin_combine");
  const id = Number(form.get("equipo_id"));
  await supabaseAdmin().from("equipos").update({ aprobado: true }).eq("id", id);
  await auditar({ usuario_id: u.id, accion: "aprobar_equipo", tabla: "equipos", registro_id: String(id) });
  revalidatePath("/admin/atletas");
}

// ------------------------------------------------------------ Usuarios administradores
export async function crearAdminCombine(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const u = await requiereRol("admin_general");
  const nombre = String(form.get("nombre") ?? "").trim();
  const correo = String(form.get("correo") ?? "").trim().toLowerCase();
  if (!nombre || !/^\S+@\S+\.\S+$/.test(correo)) return { error: "Escribe nombre y correo válidos." };
  const sb = supabaseAdmin();
  const temporal = crypto.randomUUID().replace(/-/g, "").slice(0, 14) + "A1";
  const { data, error } = await sb.auth.admin.createUser({ email: correo, password: temporal, email_confirm: true });
  if (error || !data.user) return { error: "No se pudo crear la cuenta (¿el correo ya existe?)." };
  await sb.from("usuarios").insert({ id: data.user.id, rol: "admin_combine", estado: "activo", nombre, correo_contacto: correo, debe_cambiar_contrasena: true });
  const { data: link } = await sb.auth.admin.generateLink({ type: "recovery", email: correo });
  if (link?.properties?.hashed_token)
    await enviarCorreo(correo, "Tu acceso de Administrador de Combine en 40 YRD",
      plantillaCorreo(`Hola, ${nombre}`, "Te dieron de alta como Administrador de Combine. Define tu contraseña con este enlace de un solo uso.",
        { texto: "Definir contraseña", url: `${urlSitio()}/auth/confirmar?token_hash=${link.properties.hashed_token}&type=recovery` }));
  await auditar({ usuario_id: u.id, accion: "alta_admin_combine", tabla: "usuarios", registro_id: data.user.id });
  revalidatePath("/admin/usuarios");
  return { ok: `${nombre} recibirá un correo para definir su contraseña.` };
}

export async function cambiarEstadoUsuario(form: FormData) {
  const u = await requiereRol("admin_general");
  const id = String(form.get("usuario_id"));
  const estado = String(form.get("estado"));
  const motivo = String(form.get("motivo") ?? "") || null;
  if (id === u.id) return;
  const sb = supabaseAdmin();
  const { data: antes } = await sb.from("usuarios").select("estado").eq("id", id).single();
  await sb.from("usuarios").update({ estado }).eq("id", id);
  await sb.from("cambios_estado_cuenta").insert({ usuario_id: id, estado_anterior: antes?.estado, estado_nuevo: estado, motivo, responsable_id: u.id });
  await auditar({ usuario_id: u.id, accion: "cambio_estado_cuenta", tabla: "usuarios", registro_id: id, antes, despues: { estado }, motivo: motivo ?? undefined });
  revalidatePath("/admin/usuarios");
}

// ------------------------------------------------------------ Position Drills (Checo 2026-12-10)
export type EstadoDrills = { error?: string; ok?: string; errores?: { hoja: string; fila: number; mensaje: string }[] } | undefined;
const normNombre = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/** Carga el formato lleno. Si hay cualquier error no se guarda nada y se indica hoja y renglón. Reemplaza Borradores. */
export async function cargarDrills(_: EstadoDrills, form: FormData): Promise<EstadoDrills> {
  const u = await requiereRol("admin_general", "admin_combine");
  const combineId = String(form.get("combine_id"));
  const archivo = form.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) return { error: "Elige el formato de Position Drills (.xlsx)." };
  if (archivo.size > 5 * 1024 * 1024) return { error: "El archivo pesa más de 5 MB." };
  let leido;
  try {
    leido = await leerFormatoDrills(await archivo.arrayBuffer());
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo leer el archivo." };
  }
  const sb = supabaseAdmin();
  const { data: combine } = await sb.from("combines").select("folio, admin_combine_id").eq("id", combineId).single();
  if (!combine || (u.rol === "admin_combine" && combine.admin_combine_id !== u.id)) return { error: "No tienes acceso a este Combine." };
  if (leido.folioCombine && leido.folioCombine.toUpperCase() !== combine.folio)
    return { error: `El formato es del Combine ${leido.folioCombine}, no de ${combine.folio}.` };
  const errores = [...leido.errores];
  const { data: ins } = await sb.from("inscripciones").select("folio_atleta, atleta_id, atletas(nombre_completo, posicion_principal)").eq("combine_id", combineId);
  const porFolio = new Map((ins ?? []).map((i) => [i.folio_atleta as number, i]));
  const { data: previas } = await sb.from("drills_evaluaciones").select("atleta_id, estado").eq("combine_id", combineId);
  const estadoPrevio = new Map((previas ?? []).map((p) => [p.atleta_id as string, p.estado as string]));
  const guardar: Record<string, unknown>[] = [];
  for (const f of leido.filas) {
    const i = porFolio.get(f.folio);
    const a = i?.atletas as unknown as { nombre_completo: string; posicion_principal: string } | undefined;
    if (!i || !a) { errores.push({ hoja: f.hoja, fila: f.fila, mensaje: `Folio ${f.folio} (${f.nombre}) no está inscrito en este Combine.` }); continue; }
    if (normNombre(a.nombre_completo) !== normNombre(f.nombre)) { errores.push({ hoja: f.hoja, fila: f.fila, mensaje: `El folio ${f.folio} es de ${a.nombre_completo}, no de ${f.nombre}.` }); continue; }
    if (hojaDePosicion(a.posicion_principal) !== f.hoja) { errores.push({ hoja: f.hoja, fila: f.fila, mensaje: `${a.nombre_completo} es ${a.posicion_principal}: va en la hoja ${hojaDePosicion(a.posicion_principal)}.` }); continue; }
    const previo = estadoPrevio.get(i.atleta_id);
    if (previo && previo !== "borrador") { errores.push({ hoja: f.hoja, fila: f.fila, mensaje: `${a.nombre_completo} ya está ${previo === "enviada" ? "Enviada a publicación" : "Publicada"}: no se reemplaza.` }); continue; }
    const r = resumenDrills(f.calificaciones);
    guardar.push({
      combine_id: combineId, atleta_id: i.atleta_id, folio_atleta: f.folio, grupo: f.hoja, calificaciones: f.calificaciones,
      drills_total: f.calificaciones.length, drills_marcados: r.marcados, promedio: r.promedio, estrellas: r.estrellas,
      coach: f.coach, observaciones: f.observaciones, estado: "borrador", cargada_por: u.id, cargada_en: new Date().toISOString(),
    });
  }
  if (errores.length) return { error: `No se guardó nada: ${errores.length === 1 ? "hay 1 error" : `hay ${errores.length} errores`}. Corrígelos en el formato y vuelve a cargarlo.`, errores };
  if (!guardar.length) return { error: "El formato no tiene calificaciones marcadas." };
  const { error } = await sb.from("drills_evaluaciones").upsert(guardar, { onConflict: "combine_id,atleta_id" });
  if (error) return { error: "No se pudo guardar: " + error.message };
  await auditar({ usuario_id: u.id, accion: "carga_drills", tabla: "combines", registro_id: combineId, despues: { atletas: guardar.length, archivo: archivo.name } });
  revalidatePath(`/admin/combines/${combineId}`);
  return { ok: `${guardar.length} ${guardar.length === 1 ? "atleta guardado" : "atletas guardados"} en Borrador.` };
}

export async function enviarDrills(form: FormData) {
  const u = await requiereRol("admin_general", "admin_combine");
  const combineId = String(form.get("combine_id"));
  const sb = supabaseAdmin();
  const { data } = await sb.from("drills_evaluaciones").update({ estado: "enviada", enviada_por: u.id, enviada_en: new Date().toISOString() })
    .eq("combine_id", combineId).eq("estado", "borrador").select("id");
  await auditar({ usuario_id: u.id, accion: "enviar_drills", tabla: "combines", registro_id: combineId, despues: { atletas: data?.length ?? 0 } });
  revalidatePath(`/admin/combines/${combineId}`);
  redirect(`/admin/combines/${combineId}?aviso=drills_enviados&n=${data?.length ?? 0}`);
}

export async function publicarDrills(form: FormData) {
  const u = await requiereRol("admin_general");
  const combineId = String(form.get("combine_id"));
  const sb = supabaseAdmin();
  const { data } = await sb.from("drills_evaluaciones").update({ estado: "publicada", publicada_por: u.id, publicada_en: new Date().toISOString() })
    .eq("combine_id", combineId).eq("estado", "enviada").select("atleta_id");
  // Position Drills suman el 10 % de la puntuación del Combine (Checo 2026-12-18).
  let recalculadas = 0;
  try {
    recalculadas = await recalcularPorDrills(sb, combineId, (data ?? []).map((d) => d.atleta_id as string));
    if (recalculadas) await sb.rpc("registrar_top25"); // con la nueva puntuación alguien puede entrar al TOP 25
  } catch (e) { console.error(e); }
  await auditar({ usuario_id: u.id, accion: "publicar_drills", tabla: "combines", registro_id: combineId, despues: { atletas: data?.length ?? 0, evaluaciones_recalculadas: recalculadas } });
  revalidatePath("/", "layout");
  redirect(`/admin/combines/${combineId}?aviso=drills_publicados&n=${data?.length ?? 0}`);
}

// ------------------------------------------------------------ Pago en línea (solo Admin General)
export async function guardarVentaEnLinea(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const u = await requiereRol("admin_general");
  const combineId = String(form.get("combine_id"));
  const g = (k: string) => String(form.get(k) ?? "").trim() || null;
  const precio = g("precio") ? Number(g("precio")) : null;
  const pct = g("descuento_sede_pct") ? Number(g("descuento_sede_pct")) : 20;
  const abiertas = form.get("inscripciones_abiertas") === "on";
  if (precio != null && (!Number.isFinite(precio) || precio < 0)) return { error: "Precio no válido." };
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) return { error: "El descuento debe estar entre 0 y 100%." };
  if (abiertas && !precio) return { error: "Para abrir inscripciones primero pon el precio." };
  const cambios = {
    precio, inscripciones_abiertas: abiertas, inscripcion_cierra: g("inscripcion_cierra"),
    equipo_sede_id: g("equipo_sede_id") ? Number(g("equipo_sede_id")) : null, descuento_sede_pct: pct,
  };
  const { error } = await supabaseAdmin().from("combines").update(cambios).eq("id", combineId);
  if (error) return { error: "No se pudo guardar." };
  await auditar({ usuario_id: u.id, accion: "configurar_pago_en_linea", tabla: "combines", registro_id: combineId, despues: cambios });
  revalidatePath(`/admin/combines/${combineId}`);
  return { ok: abiertas ? "Guardado. Las inscripciones en línea están ABIERTAS." : "Guardado. Inscripciones en línea cerradas." };
}

export async function guardarListaSede(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const u = await requiereRol("admin_general");
  const combineId = String(form.get("combine_id"));
  const lista = leerListaSede(String(form.get("lista") ?? ""));
  const sb = supabaseAdmin();
  await sb.from("combine_lista_sede").delete().eq("combine_id", combineId);
  if (lista.length) {
    const { error } = await sb.from("combine_lista_sede").insert(lista.map((l) => ({ ...l, combine_id: combineId })));
    if (error) return { error: "No se pudo guardar la lista." };
  }
  await auditar({ usuario_id: u.id, accion: "lista_equipo_sede", tabla: "combine_lista_sede", registro_id: combineId, despues: { jugadores: lista.length } });
  revalidatePath(`/admin/combines/${combineId}`);
  return { ok: `Lista del equipo sede guardada: ${lista.length} jugadores.` };
}

// ------------------------------------------------------------ Field Record (captura en sitio)
export async function configurarFieldRecord(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const u = await requiereRol("admin_general", "admin_combine");
  const combineId = String(form.get("combine_id"));
  const accion = String(form.get("accion"));
  const sb = supabaseAdmin();
  const { data: c } = await sb.from("combines").select("admin_combine_id").eq("id", combineId).single();
  if (u.rol === "admin_combine" && c?.admin_combine_id !== u.id) return { error: "Este Combine no está a tu cargo." };
  let cambios;
  if (accion === "apagar") cambios = { field_record: false, field_codigo: null, field_codigo_fecha: null };
  else {
    const clave = normalizarClave(String(form.get("clave") ?? ""));
    if (!CLAVE_VALIDA.test(clave)) return { error: "La clave debe tener 7 letras o números." };
    if (claveDebil(clave)) return { error: "Esa clave es fácil de adivinar (por ejemplo, ciudad + año). Usa la sugerida o mezcla letras y números al azar." };
    const { data: otro } = await sb.from("combines").select("id").eq("field_record", true).eq("field_codigo", clave).neq("id", combineId).limit(1).maybeSingle();
    if (otro) return { error: "Esa clave ya la usa otro Combine activo. Elige otra." };
    cambios = { field_record: true, field_codigo: clave, field_codigo_fecha: hoyMx() };
  }
  await sb.from("combines").update(cambios).eq("id", combineId);
  await auditar({ usuario_id: u.id, accion: accion === "apagar" ? "field_record_apagar" : "field_record_clave", tabla: "combines", registro_id: combineId });
  revalidatePath(`/admin/combines/${combineId}`);
  revalidatePath("/", "layout");
  return { ok: accion === "apagar" ? "Field Record apagado." : "Clave del día guardada." };
}

// ------------------------------------------------------------ Field Record · grupos de rotación
async function combineACargo(combineId: string) {
  const u = await requiereRol("admin_general", "admin_combine");
  const { data: c } = await supabaseAdmin().from("combines").select("admin_combine_id").eq("id", combineId).single();
  if (u.rol === "admin_combine" && c?.admin_combine_id !== u.id) return null;
  return u;
}

/** Guarda la configuración de grupos y asigna a cada inscrito pagado su grupo (reemplaza ajustes previos). */
export async function guardarGrupos(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const combineId = String(form.get("combine_id"));
  const u = await combineACargo(combineId);
  if (!u) return { error: "Este Combine no está a tu cargo." };
  let cfg: ConfigGrupos;
  try {
    cfg = JSON.parse(String(form.get("config")));
  } catch {
    return { error: "Configuración no válida." };
  }
  cfg.grupos = (cfg.grupos ?? []).filter((g) => g.posiciones.length > 0).map((g, k) => ({ nombre: `G${k + 1}`, posiciones: g.posiciones }));
  cfg.tope = cfg.tope && cfg.tope > 0 ? Math.floor(cfg.tope) : null;
  if (!cfg.grupos.length) return { error: "Marca al menos una posición en un grupo." };
  const sb = supabaseAdmin();
  const { data: ins } = await sb.from("inscripciones").select("id, folio_atleta, atletas(posicion_principal)").eq("combine_id", combineId).eq("estado_pago", "Pagado");
  const asign = generarGrupos(cfg, (ins ?? []).map((i) => ({ id: i.id, folio: i.folio_atleta, posicion: (i.atletas as unknown as { posicion_principal: string }).posicion_principal })));
  await sb.from("combines").update({ field_grupos: cfg }).eq("id", combineId);
  const porGrupo = new Map<string, string[]>();
  for (const [id, g] of asign) porGrupo.set(g, [...(porGrupo.get(g) ?? []), id]);
  await Promise.all([...porGrupo].map(([g, ids]) => sb.from("inscripciones").update({ grupo: g }).in("id", ids)));
  await auditar({ usuario_id: u.id, accion: "field_grupos", tabla: "combines", registro_id: combineId });
  revalidatePath(`/admin/combines/${combineId}`);
  return { ok: `Grupos guardados: ${porGrupo.size} grupo${porGrupo.size === 1 ? "" : "s"}.` };
}

/** Mueve a un atleta de grupo a mano. */
export async function moverGrupo(combineId: string, inscripcionId: string, grupo: string) {
  const u = await combineACargo(combineId);
  if (!u) return { error: "Este Combine no está a tu cargo." };
  await supabaseAdmin().from("inscripciones").update({ grupo: grupo || null }).eq("id", inscripcionId).eq("combine_id", combineId);
  revalidatePath(`/admin/combines/${combineId}`);
  return { ok: true };
}

/** Envía a cada inscrito pagado un correo con su folio, su nombre y su grupo. */
export async function enviarGrupos(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const combineId = String(form.get("combine_id"));
  const u = await combineACargo(combineId);
  if (!u) return { error: "Este Combine no está a tu cargo." };
  const sb = supabaseAdmin();
  const { data: c } = await sb.from("combines").select("field_grupos").eq("id", combineId).single();
  if (!c?.field_grupos) return { error: "Primero guarda los grupos." };
  const r = await enviarListaGrupos(combineId);
  await sb.from("combines").update({ field_grupos: { ...c.field_grupos, enviado_en: new Date().toISOString(), enviados: r.enviados } }).eq("id", combineId);
  await auditar({ usuario_id: u.id, accion: "field_grupos_enviar", tabla: "combines", registro_id: combineId });
  revalidatePath(`/admin/combines/${combineId}`);
  return r.errores ? { error: `Enviados ${r.enviados}; ${r.errores} sin correo válido o con error.` } : { ok: `Aviso de grupo enviado a ${r.enviados} inscritos.` };
}

// ------------------------------------------------------------ Aviso de nuevo Combine (solo Admin General)
export async function probarAvisoCombine(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const u = await requiereRol("admin_general");
  const combineId = String(form.get("combine_id"));
  const { data: yo } = await supabaseAdmin().from("usuarios").select("correo_contacto").eq("id", u.id).single();
  if (!yo?.correo_contacto) return { error: "Tu usuario no tiene correo de contacto." };
  const n = await enviarPruebaAviso(combineId, yo.correo_contacto, u.nombre);
  return n === 2 ? { ok: `Te enviamos las 2 versiones de prueba a ${yo.correo_contacto}.` } : { error: "No se pudo enviar la prueba. ¿El Combine ya tiene precio?" };
}

export async function enviarAvisoATodos(_: EstadoAccion, form: FormData): Promise<EstadoAccion> {
  const u = await requiereRol("admin_general");
  const combineId = String(form.get("combine_id"));
  if (form.get("confirmo") !== "on") return { error: "Marca la casilla para confirmar el envío." };
  const r = await enviarAvisoCombine(combineId, u.id);
  if (r.error) return { error: r.error };
  await auditar({ usuario_id: u.id, accion: "enviar_aviso_combine", tabla: "combines", registro_id: combineId, despues: r });
  revalidatePath(`/admin/combines/${combineId}`);
  return { ok: `Aviso enviado: ${r.repite} atletas que ya vivieron un Combine y ${r.primero} Pre-registros.` };
}

// ============================================================ Playeras (Checo 2026-12-24)

/** Talla que pidió y talla que realmente se llevó el día del Combine. */
export async function guardarPlayera(form: FormData) {
  const u = await requiereRol("admin_general", "admin_combine");
  const id = String(form.get("inscripcion_id"));
  const pedida = String(form.get("talla_playera") ?? "");
  const entregada = String(form.get("talla_entregada") ?? "");
  const cambios = {
    talla_playera: esTalla(pedida) ? pedida : null,
    talla_entregada: esTalla(entregada) ? entregada : null,
    playera_entregada_en: esTalla(entregada) ? new Date().toISOString() : null,
  };
  const sb = supabaseAdmin();
  const { data } = await sb.from("inscripciones").update(cambios).eq("id", id).select("combine_id").single();
  await auditar({ usuario_id: u.id, accion: "playera", tabla: "inscripciones", registro_id: id, despues: cambios });
  if (data) revalidatePath(`/admin/combines/${data.combine_id}`);
}

/** Playeras compradas para este Combine, por talla. */
export async function guardarPlayerasCompradas(form: FormData) {
  const u = await requiereRol("admin_general");
  const id = String(form.get("combine_id"));
  const compradas = Object.fromEntries(TALLAS.map((t) => [t, Math.max(0, Math.floor(Number(form.get(`compradas_${t}`) ?? 0)) || 0)]));
  await supabaseAdmin().from("combines").update({ playeras_compradas: compradas }).eq("id", id);
  await auditar({ usuario_id: u.id, accion: "playeras_compradas", tabla: "combines", registro_id: id, despues: compradas });
  revalidatePath(`/admin/combines/${id}`);
}

/** Guía de medidas del proveedor actual; aplica a todos los Combines. */
export async function guardarGuiaPlayeras(form: FormData) {
  const u = await requiereRol("admin_general");
  const texto = (k: string) => String(form.get(k) ?? "").trim().slice(0, 40);
  const medidas = Object.fromEntries(TALLAS.map((t) => [t, { pecho: texto(`pecho_${t}`), largo: texto(`largo_${t}`) }]));
  await supabaseAdmin().from("guia_playeras").upsert({ id: 1, proveedor: texto("proveedor") || null, medidas, actualizado_en: new Date().toISOString(), actualizado_por: u.id });
  await auditar({ usuario_id: u.id, accion: "guia_playeras", tabla: "guia_playeras", registro_id: "1", despues: medidas });
  revalidatePath(`/admin/combines/${String(form.get("combine_id"))}`);
}
