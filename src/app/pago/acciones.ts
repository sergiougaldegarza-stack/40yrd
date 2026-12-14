"use server";
import { redirect } from "next/navigation";
import { usuarioActual } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { auditar } from "@/lib/auditoria";
import { crearPreferencia, leerPaseDePago, mpConfigurado } from "@/lib/mercadoPago";
import { combinesParaAtleta } from "@/lib/inscripcionEnLinea";

export type EstadoPago = { error?: string } | undefined;

/**
 * Botón "Pagar": aparta (o reutiliza) la inscripción en "Pendiente" con el precio que le toca
 * y manda al atleta a la página de pago de Mercado Pago (tarjeta, transferencia SPEI o efectivo en OXXO y tiendas).
 * Quién paga: el atleta con sesión, o quien acaba de terminar su Pre-registro (pase firmado de 2 horas).
 */
export async function pagarInscripcion(_: EstadoPago, form: FormData): Promise<EstadoPago> {
  if (!mpConfigurado()) return { error: "El pago en línea todavía no está activo. Escríbenos a contacto@40yrd.mx." };
  const combineId = String(form.get("combine_id") ?? "");
  const sb = supabaseAdmin();

  let atletaId = leerPaseDePago(String(form.get("pase") ?? ""));
  let usuarioId: string | null = null;
  if (!atletaId) {
    const u = await usuarioActual();
    if (!u || u.rol !== "atleta" || u.estado !== "activo") return { error: "Entra con tu cuenta para pagar." };
    usuarioId = u.id;
    atletaId = (await sb.from("atletas").select("id").eq("usuario_id", u.id).maybeSingle()).data?.id ?? null;
  }
  if (!atletaId) return { error: "No encontramos tu Pre-registro." };

  const opcion = (await combinesParaAtleta(atletaId)).find((c) => c.id === combineId);
  if (!opcion) return { error: "Las inscripciones de ese Combine ya cerraron." };
  if (opcion.estado === "pagado") return { error: "Ya estás inscrito y pagado en este Combine." };
  if (opcion.lleno && opcion.estado === "sin_inscripcion") return { error: "El cupo está lleno. Escríbenos a contacto@40yrd.mx y te avisamos si se libera un lugar." };

  // Inscripción en "Pendiente" con el precio que le toca (se reutiliza si ya existía).
  let { data: ins } = await sb.from("inscripciones").select("id, folio_atleta").eq("combine_id", combineId).eq("atleta_id", atletaId).maybeSingle();
  for (let intento = 0; !ins && intento < 4; intento++) {
    const { data: max } = await sb.from("inscripciones").select("folio_atleta").eq("combine_id", combineId).order("folio_atleta", { ascending: false }).limit(1).maybeSingle();
    const r = await sb.from("inscripciones").insert({ combine_id: combineId, atleta_id: atletaId, folio_atleta: (max?.folio_atleta ?? 0) + 1, estado_pago: "Pendiente", precio_aplicado: opcion.monto, descuento_sede: opcion.descuento }).select("id, folio_atleta").single();
    if (r.data) ins = r.data;
    else if (r.error?.code !== "23505") break; // 23505 = folio tomado al mismo tiempo: reintentar
    else ({ data: ins } = await sb.from("inscripciones").select("id, folio_atleta").eq("combine_id", combineId).eq("atleta_id", atletaId).maybeSingle());
  }
  if (!ins) return { error: "No pudimos apartar tu lugar. Intenta de nuevo." };
  await sb.from("inscripciones").update({ precio_aplicado: opcion.monto, descuento_sede: opcion.descuento }).eq("id", ins.id).neq("estado_pago", "Pagado");

  const { data: a } = await sb.from("atletas").select("nombre_completo, correo").eq("id", atletaId).single();
  let url: string;
  try {
    const pref = await crearPreferencia({
      inscripcionId: ins.id,
      titulo: `Inscripción ${opcion.nombre}`,
      descripcion: `${a?.nombre_completo ?? "Atleta"} · ${opcion.sede}, ${opcion.ciudad} · ${opcion.fecha}`,
      monto: opcion.monto,
      correo: a?.correo ?? null,
      cierra: opcion.cierra,
    });
    await sb.from("pagos").insert({ inscripcion_id: ins.id, preferencia_id: pref.id, estado: "creado", monto: opcion.monto });
    url = process.env.MP_ACCESS_TOKEN?.startsWith("TEST-") ? pref.sandbox_init_point : pref.init_point;
  } catch (e) {
    console.error(e);
    return { error: "Mercado Pago no respondió. Intenta de nuevo en unos minutos." };
  }
  await auditar({ usuario_id: usuarioId, accion: "iniciar_pago", tabla: "inscripciones", registro_id: ins.id, despues: { monto: opcion.monto, descuento_sede: opcion.descuento } });
  redirect(url);
}
