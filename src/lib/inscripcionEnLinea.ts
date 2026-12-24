import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { GuiaPlayeras } from "@/lib/playeras";
import { conceptoTransferencia } from "@/lib/transferencia";
import { fechaCierre, hoyMx, inscripcionAbierta, precioPara, type CombineVenta } from "@/lib/precioInscripcion";

export interface OpcionCombine {
  id: string; nombre: string; ciudad: string; sede: string; fecha: string; hora_inicio: string | null;
  cierra: string; monto: number; precio_lista: number; descuento: boolean; lleno: boolean;
  estado: "sin_inscripcion" | "pendiente" | "por_validar" | "pagado";
  /** Hasta cuándo tiene apartado su lugar (transferencia o pago con Mercado Pago en curso). */
  apartado_hasta: string | null;
  /** Si eligió transferencia: concepto (folio de inscripción) y hasta cuándo se le aparta el lugar. */
  transferencia: { concepto: string; apartado_hasta: string | null } | null;
  /** Talla de playera que ya escogió para este Combine. */
  talla: string | null;
}

const CAMPOS = "id, folio, nombre, ciudad, sede, fecha, hora_inicio, cupo, precio, publicado, inscripciones_abiertas, inscripcion_cierra, equipo_sede_id, descuento_sede_pct";

/** Combines con inscripción en línea abierta, con el precio que le toca a ese atleta y su estado. */
export async function combinesParaAtleta(atletaId: string): Promise<OpcionCombine[]> {
  const sb = supabaseAdmin();
  const hoy = hoyMx();
  const [{ data: a }, { data: cs }, { data: mias }] = await Promise.all([
    sb.from("atletas").select("id, equipo_id, numero_documento").eq("id", atletaId).single(),
    sb.from("combines").select(CAMPOS).eq("publicado", true).eq("inscripciones_abiertas", true).gt("fecha", hoy).order("fecha"),
    sb.from("inscripciones").select("combine_id, folio_atleta, estado_pago, metodo_pago, apartado_hasta, talla_playera").eq("atleta_id", atletaId),
  ]);
  if (!a) return [];
  const abiertos = (cs ?? []).filter((c) => inscripcionAbierta(c as CombineVenta, hoy));
  const ids = abiertos.map((c) => c.id);
  const [{ data: lista }, { data: pagados }] = ids.length
    ? await Promise.all([
        sb.from("combine_lista_sede").select("combine_id").eq("numero_documento", a.numero_documento).in("combine_id", ids),
        sb.from("inscripciones").select("combine_id, estado_pago, apartado_hasta").in("estado_pago", ["Pagado", "Por validar", "Pendiente"]).in("combine_id", ids),
      ])
    : [{ data: [] }, { data: [] }];
  const enLista = new Set((lista ?? []).map((l) => l.combine_id));
  const ocupados = new Map<string, number>();
  // Ocupan lugar: pagados, comprobantes por validar y transferencias apartadas que no han vencido.
  const ahora = new Date().toISOString();
  for (const p of pagados ?? []) {
    if (p.estado_pago === "Pendiente" && !(p.apartado_hasta && p.apartado_hasta > ahora)) continue;
    ocupados.set(p.combine_id, (ocupados.get(p.combine_id) ?? 0) + 1);
  }
  const mio = new Map((mias ?? []).map((i) => [i.combine_id, i]));
  return abiertos.map((c) => {
    const { monto, descuento } = precioPara(c as CombineVenta, a, enLista.has(c.id));
    const ins = mio.get(c.id);
    const ep = ins?.estado_pago;
    return {
      id: c.id, nombre: c.nombre, ciudad: c.ciudad, sede: c.sede, fecha: c.fecha, hora_inicio: c.hora_inicio,
      cierra: fechaCierre(c), monto, precio_lista: Number(c.precio), descuento,
      lleno: !!c.cupo && (ocupados.get(c.id) ?? 0) >= c.cupo,
      estado: ep === "Pagado" ? "pagado" : ep === "Por validar" ? "por_validar" : ep ? "pendiente" : "sin_inscripcion",
      apartado_hasta: ins?.apartado_hasta ?? null,
      talla: ins?.talla_playera ?? null,
      transferencia: ins?.metodo_pago === "transferencia" ? { concepto: conceptoTransferencia(c.folio, ins.folio_atleta), apartado_hasta: ins.apartado_hasta } : null,
    };
  });
}

/** Guía de medidas de playera del proveedor actual (la llena el Admin General). */
export async function guiaPlayeras(): Promise<GuiaPlayeras | null> {
  const { data } = await supabaseAdmin().from("guia_playeras").select("proveedor, medidas").eq("id", 1).maybeSingle();
  return data ? { proveedor: data.proveedor, medidas: (data.medidas ?? {}) as GuiaPlayeras["medidas"] } : null;
}
