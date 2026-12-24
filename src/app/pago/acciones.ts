"use server";
import { redirect } from "next/navigation";
import { usuarioActual } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { auditar } from "@/lib/auditoria";
import { crearOrden, leerPaseDePago, mpConfigurado } from "@/lib/mercadoPago";
import { combinesParaAtleta, type OpcionCombine } from "@/lib/inscripcionEnLinea";
import { esTalla } from "@/lib/playeras";
import { diasVigenciaPago } from "@/lib/mercadoPagoEstados";
import { datosTransferencia, HORAS_APARTADO } from "@/lib/transferencia";

export type EstadoPago = { error?: string } | undefined;
export type DatosParaTransferir = { banco: string; titular: string; clabe: string; monto: number; concepto: string; apartado_hasta: string };
export type EstadoTransferencia = { error?: string; datos?: DatosParaTransferir; subido?: boolean } | undefined;

/** Quién paga: el atleta con sesión, o quien acaba de terminar su Pre-registro (pase firmado de 2 horas). */
async function atletaQuePaga(form: FormData) {
  const sb = supabaseAdmin();
  const atletaPase = leerPaseDePago(String(form.get("pase") ?? ""));
  if (atletaPase) return { atletaId: atletaPase, usuarioId: null as string | null };
  const u = await usuarioActual();
  if (!u || u.rol !== "atleta" || u.estado !== "activo") return { error: "Entra con tu cuenta para pagar." };
  const atletaId = (await sb.from("atletas").select("id").eq("usuario_id", u.id).maybeSingle()).data?.id ?? null;
  return atletaId ? { atletaId, usuarioId: u.id as string | null } : { error: "No encontramos tu Pre-registro." };
}

/** Aparta (o reutiliza) la inscripción en "Pendiente" con el precio que le toca a ese atleta. */
async function apartarInscripcion(form: FormData): Promise<{ error: string } | { atletaId: string; usuarioId: string | null; opcion: OpcionCombine; ins: { id: string; folio_atleta: number } }> {
  const quien = await atletaQuePaga(form);
  if ("error" in quien) return { error: quien.error! };
  const { atletaId, usuarioId } = quien;
  const combineId = String(form.get("combine_id") ?? "");
  const talla = String(form.get("talla") ?? "");
  if (!esTalla(talla)) return { error: "Escoge la talla de tu playera." };
  const sb = supabaseAdmin();
  const opcion = (await combinesParaAtleta(atletaId)).find((c) => c.id === combineId);
  if (!opcion) return { error: "Las inscripciones de ese Combine ya cerraron." };
  if (opcion.estado === "pagado") return { error: "Ya estás inscrito y pagado en este Combine." };
  if (opcion.estado === "por_validar") return { error: "Ya recibimos tu comprobante; lo estamos validando." };
  if (opcion.lleno && opcion.estado === "sin_inscripcion") return { error: "El cupo está lleno. Escríbenos a contacto@40yrd.mx y te avisamos si se libera un lugar." };

  let { data: ins } = await sb.from("inscripciones").select("id, folio_atleta").eq("combine_id", combineId).eq("atleta_id", atletaId).maybeSingle();
  for (let intento = 0; !ins && intento < 4; intento++) {
    const { data: max } = await sb.from("inscripciones").select("folio_atleta").eq("combine_id", combineId).order("folio_atleta", { ascending: false }).limit(1).maybeSingle();
    const r = await sb.from("inscripciones").insert({ combine_id: combineId, atleta_id: atletaId, folio_atleta: (max?.folio_atleta ?? 0) + 1, estado_pago: "Pendiente", talla_playera: talla, precio_aplicado: opcion.monto, descuento_sede: opcion.descuento }).select("id, folio_atleta").single();
    if (r.data) ins = r.data;
    else if (r.error?.code !== "23505") break; // 23505 = folio tomado al mismo tiempo: reintentar
    else ({ data: ins } = await sb.from("inscripciones").select("id, folio_atleta").eq("combine_id", combineId).eq("atleta_id", atletaId).maybeSingle());
  }
  if (!ins) return { error: "No pudimos apartar tu lugar. Intenta de nuevo." };
  await sb.from("inscripciones").update({ precio_aplicado: opcion.monto, descuento_sede: opcion.descuento, talla_playera: talla }).eq("id", ins.id).neq("estado_pago", "Pagado");
  return { atletaId, usuarioId, opcion, ins };
}

/**
 * Botón "Pagar": aparta (o reutiliza) la inscripción en "Pendiente" con el precio que le toca
 * y manda al atleta a la página de pago de Mercado Pago (tarjeta, transferencia SPEI o efectivo en OXXO y tiendas).
 * Quién paga: el atleta con sesión, o quien acaba de terminar su Pre-registro (pase firmado de 2 horas).
 */
/**
 * Botón "Pagar con Mercado Pago": aparta la inscripción y manda al atleta a la página de pago de Mercado Pago
 * (tarjeta, transferencia SPEI o efectivo en OXXO y tiendas).
 */
export async function pagarInscripcion(_: EstadoPago, form: FormData): Promise<EstadoPago> {
  if (!mpConfigurado()) return { error: "El pago con Mercado Pago todavía no está activo. Escríbenos a contacto@40yrd.mx." };
  const r = await apartarInscripcion(form);
  if ("error" in r) return { error: r.error };
  const { atletaId, usuarioId, opcion, ins } = r;
  const sb = supabaseAdmin();
  // El pago en curso (también OXXO o SPEI, que tardan en acreditarse) aparta el lugar para que no haya sobrecupo.
  const ahora = Date.now();
  const vigente = opcion.apartado_hasta && new Date(opcion.apartado_hasta).getTime() > ahora ? opcion.apartado_hasta : null;
  if (!vigente && opcion.lleno) return { error: "El cupo está lleno. Escríbenos a contacto@40yrd.mx y te avisamos si se libera un lugar." };
  const dias = diasVigenciaPago(opcion.cierra, vigente, ahora);
  const hasta = vigente ?? new Date(ahora + dias * 86_400_000).toISOString();
  await sb.from("inscripciones").update({ metodo_pago: "mercadopago", apartado_hasta: hasta }).eq("id", ins.id).eq("estado_pago", "Pendiente");

  const { data: a } = await sb.from("atletas").select("nombre_completo, correo").eq("id", atletaId).single();
  let url: string;
  try {
    const orden = await crearOrden({
      inscripcionId: ins.id,
      titulo: `Inscripción ${opcion.nombre}`,
      descripcion: `${a?.nombre_completo ?? "Atleta"} · ${opcion.sede}, ${opcion.ciudad} · ${opcion.fecha}`,
      monto: opcion.monto,
      correo: a?.correo ?? null,
      dias,
    });
    await sb.from("pagos").insert({ inscripcion_id: ins.id, preferencia_id: orden.id, mp_pago_id: orden.id, estado: orden.status ?? "created", monto: opcion.monto });
    url = orden.checkout_url;
  } catch (e) {
    console.error(e);
    return { error: "Mercado Pago no respondió. Intenta de nuevo en unos minutos." };
  }
  await auditar({ usuario_id: usuarioId, accion: "iniciar_pago", tabla: "inscripciones", registro_id: ins.id, despues: { monto: opcion.monto, descuento_sede: opcion.descuento } });
  redirect(url);
}

/**
 * "Pagar por transferencia" (sin comisión): aparta el lugar 48 horas y muestra los datos de la cuenta,
 * el monto exacto y el concepto (folio de inscripción). Volver a pedirlo no alarga un apartado vigente.
 */
export async function elegirTransferencia(_: EstadoTransferencia, form: FormData): Promise<EstadoTransferencia> {
  const cuenta = datosTransferencia();
  if (!cuenta) return { error: "El pago por transferencia todavía no está activo." };
  const r = await apartarInscripcion(form);
  if ("error" in r) return { error: r.error };
  const { usuarioId, opcion, ins } = r;
  const sb = supabaseAdmin();
  const ahora = new Date();
  const vigente = opcion.transferencia?.apartado_hasta && new Date(opcion.transferencia.apartado_hasta) > ahora ? opcion.transferencia.apartado_hasta : null;
  if (!vigente && opcion.lleno) return { error: "Tu apartado venció y el cupo ya está lleno. Escríbenos a contacto@40yrd.mx." };
  const hasta = vigente ?? new Date(ahora.getTime() + HORAS_APARTADO * 3600_000).toISOString();
  await sb.from("inscripciones").update({ metodo_pago: "transferencia", apartado_hasta: hasta }).eq("id", ins.id).eq("estado_pago", "Pendiente");
  const { data: c } = await sb.from("combines").select("folio").eq("id", opcion.id).single();
  const concepto = `${c?.folio ?? "40YRD"}-${String(ins.folio_atleta).padStart(3, "0")}`;
  if (!vigente) await auditar({ usuario_id: usuarioId, accion: "elegir_transferencia", tabla: "inscripciones", registro_id: ins.id, despues: { monto: opcion.monto, apartado_hasta: hasta } });
  return { datos: { ...cuenta, monto: opcion.monto, concepto, apartado_hasta: hasta } };
}

const TIPOS_COMPROBANTE: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic" };

/** El atleta sube la foto o PDF de su comprobante (transferencia) o de su ticket (OXXO); pasa a "Por validar" y el Admin la confirma. Si Mercado Pago acredita antes, queda Pagado solo. */
export async function subirComprobante(prev: EstadoTransferencia, form: FormData): Promise<EstadoTransferencia> {
  const quien = await atletaQuePaga(form);
  if ("error" in quien) return { ...prev, error: quien.error };
  const archivo = form.get("comprobante");
  if (!(archivo instanceof File) || archivo.size === 0) return { ...prev, error: "Elige la foto o el PDF de tu comprobante." };
  const ext = TIPOS_COMPROBANTE[archivo.type];
  if (!ext) return { ...prev, error: "Sube una foto (JPG, PNG, WEBP o HEIC) o un PDF." };
  if (archivo.size > 5 * 1024 * 1024) return { ...prev, error: "El archivo pesa más de 5 MB." };
  const sb = supabaseAdmin();
  const { data: ins } = await sb.from("inscripciones").select("id, estado_pago, metodo_pago").eq("combine_id", String(form.get("combine_id") ?? "")).eq("atleta_id", quien.atletaId).maybeSingle();
  // Transferencia directa, o ticket de OXXO de un pago iniciado con Mercado Pago (Checo 2026-12-16).
  if (!ins || !ins.metodo_pago) return { ...prev, error: "Primero genera tu código de OXXO o elige pagar por transferencia." };
  if (ins.estado_pago === "Pagado") return { ...prev, error: "Tu pago ya está confirmado." };
  const path = `${ins.id}/comprobante-${Date.now()}.${ext}`;
  const { error } = await sb.storage.from("comprobantes").upload(path, archivo, { contentType: archivo.type });
  if (error) return { ...prev, error: "No pudimos subir tu comprobante. Intenta de nuevo." };
  await sb.from("inscripciones").update({ estado_pago: "Por validar", comprobante_path: path, comprobante_en: new Date().toISOString() }).eq("id", ins.id);
  await auditar({ usuario_id: quien.usuarioId, accion: "subir_comprobante", tabla: "inscripciones", registro_id: ins.id, despues: { path } });
  return { subido: true };
}
