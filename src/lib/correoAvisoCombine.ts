import "server-only";
import { enviarCorreo, enviarLote, urlSitio } from "@/lib/correo";
import { supabaseAdmin } from "@/lib/supabase/server";
import { asuntoAviso, htmlAviso, tipoAvisoPara, type DatosAviso, type TipoAviso } from "@/lib/correoAvisoHtml";
import { fechaCierre, precioPara, type CombineVenta } from "@/lib/precioInscripcion";

/**
 * Aviso de nuevo Combine (M11 2.2, Checo 2026-12-16). Lo manda el Admin General con un botón,
 * una sola vez por Combine, cuando ya tiene precio e inscripciones en línea abiertas.
 * Va a todos los atletas activos que aceptaron avisos (casilla "comunicaciones" del Pre-registro),
 * al correo del Pre-registro y al del tutor si es distinto. No va a quien ya está inscrito.
 */
const CAMPOS_COMBINE = "id, nombre, ciudad, sede, fecha, hora_inicio, cupo, precio, publicado, inscripciones_abiertas, inscripcion_cierra, equipo_sede_id, descuento_sede_pct, aviso_enviado_en";

type Combine = CombineVenta & { id: string; nombre: string; ciudad: string; sede: string; hora_inicio: string | null; cupo: number | null; aviso_enviado_en: string | null };

export interface Destinatario { atletaId: string; para: string[]; datos: DatosAviso }

async function leerCombine(combineId: string) {
  const { data } = await supabaseAdmin().from("combines").select(CAMPOS_COMBINE).eq("id", combineId).maybeSingle();
  return data as Combine | null;
}

const datosCombine = (c: Combine) => ({ nombre: c.nombre, ciudad: c.ciudad, sede: c.sede, fecha: c.fecha, hora_inicio: c.hora_inicio, cierra: fechaCierre(c), cupo: c.cupo });

/** Lista de destinatarios con la versión que le toca a cada uno (no envía nada). */
export async function destinatariosAviso(combineId: string): Promise<{ combine: Combine | null; lista: Destinatario[] }> {
  const sb = supabaseAdmin();
  const c = await leerCombine(combineId);
  if (!c) return { combine: null, lista: [] };
  const [{ data: atletas }, { data: inscritos }, { data: evs }, { data: listaSede }] = await Promise.all([
    sb.from("atletas").select("id, nombre_completo, correo, tutor_correo, equipo_id, numero_documento, activo, consentimientos(tipo, revocado_en)"),
    sb.from("inscripciones").select("atleta_id").eq("combine_id", combineId),
    sb.from("evaluaciones").select("atleta_id, puntuacion, estrellas, completa, combines(nombre)").eq("estado", "publicada"),
    sb.from("combine_lista_sede").select("numero_documento").eq("combine_id", combineId),
  ]);
  const yaInscritos = new Set((inscritos ?? []).map((i) => i.atleta_id));
  const enLista = new Set((listaSede ?? []).map((l) => l.numero_documento));
  const publicadas = new Map<string, { n: number; mejor: DatosAviso["mejor"] }>();
  for (const e of evs ?? []) {
    const p = publicadas.get(e.atleta_id) ?? { n: 0, mejor: null };
    p.n++;
    if (e.completa && e.puntuacion != null && (!p.mejor || Number(e.puntuacion) > p.mejor.puntuacion)) {
      p.mejor = { puntuacion: Number(e.puntuacion), estrellas: e.estrellas ?? 0, combine: (e.combines as unknown as { nombre: string } | null)?.nombre ?? "" };
    }
    publicadas.set(e.atleta_id, p);
  }
  const lista: Destinatario[] = [];
  for (const a of atletas ?? []) {
    const aceptaAvisos = (a.consentimientos as { tipo: string; revocado_en: string | null }[] | null ?? []).some((k) => k.tipo === "comunicaciones" && !k.revocado_en);
    const pub = publicadas.get(a.id);
    const tipo = tipoAvisoPara({ activo: a.activo, aceptaAvisos, yaInscrito: yaInscritos.has(a.id), evaluacionesPublicadas: pub?.n ?? 0 });
    if (!tipo) continue;
    const para = [...new Set([a.correo, a.tutor_correo].filter((x): x is string => !!x && x.includes("@")).map((x) => x.trim().toLowerCase()))];
    if (!para.length) continue;
    const { monto, descuento } = precioPara(c, a, enLista.has(a.numero_documento));
    lista.push({ atletaId: a.id, para, datos: { tipo, nombre: a.nombre_completo, combine: datosCombine(c), monto, descuento, mejor: tipo === "repite" ? pub?.mejor ?? null : null } });
  }
  return { combine: c, lista };
}

/** Correo de PRUEBA de las dos versiones a un solo correo (el del Admin). No marca el Combine como avisado. */
export async function enviarPruebaAviso(combineId: string, correo: string, nombre: string) {
  const c = await leerCombine(combineId);
  if (!c || !c.precio) return 0;
  const sitio = urlSitio();
  let n = 0;
  for (const tipo of ["repite", "primero"] as TipoAviso[]) {
    const datos: DatosAviso = { tipo, nombre, combine: datosCombine(c), monto: Number(c.precio), descuento: false, mejor: tipo === "repite" ? { puntuacion: 63.3, estrellas: 3, combine: "Combine de ejemplo" } : null };
    if (await enviarCorreo(correo, `[PRUEBA] ${asuntoAviso(datos)}`, htmlAviso(datos, sitio))) n++;
  }
  return n;
}

/** Envío real a todos. Solo una vez por Combine. */
export async function enviarAvisoCombine(combineId: string, usuarioId: string): Promise<{ error?: string; repite?: number; primero?: number; enviados?: number }> {
  const { combine: c, lista } = await destinatariosAviso(combineId);
  if (!c) return { error: "No existe el Combine." };
  if (c.aviso_enviado_en) return { error: "El aviso de este Combine ya se envió." };
  if (!c.publicado || !c.inscripciones_abiertas || !c.precio) return { error: "Primero publica el Combine, pon el precio y abre las inscripciones en línea." };
  if (!lista.length) return { error: "No hay atletas a quién avisar." };
  const sb = supabaseAdmin();
  // Se marca antes de enviar para que un doble clic no mande el aviso dos veces.
  const { data: marcado } = await sb.from("combines").update({ aviso_enviado_en: new Date().toISOString(), aviso_enviado_por: usuarioId })
    .eq("id", combineId).is("aviso_enviado_en", null).select("id");
  if (!marcado?.length) return { error: "El aviso de este Combine ya se envió." };
  const sitio = urlSitio();
  const enviados = await enviarLote(lista.map((d) => ({ para: d.para, asunto: asuntoAviso(d.datos), html: htmlAviso(d.datos, sitio) })));
  if (!enviados) {
    // Nada salió (Resend falló): se libera para poder intentarlo otra vez.
    await sb.from("combines").update({ aviso_enviado_en: null, aviso_enviado_por: null }).eq("id", combineId);
    return { error: "No se pudo enviar el aviso. Intenta de nuevo en unos minutos." };
  }
  await sb.from("combines").update({ aviso_enviado_n: enviados }).eq("id", combineId);
  return { enviados, repite: lista.filter((d) => d.datos.tipo === "repite").length, primero: lista.filter((d) => d.datos.tipo === "primero").length };
}
