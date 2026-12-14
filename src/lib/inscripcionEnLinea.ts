import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { fechaCierre, hoyMx, inscripcionAbierta, precioPara, type CombineVenta } from "@/lib/precioInscripcion";

export interface OpcionCombine {
  id: string; nombre: string; ciudad: string; sede: string; fecha: string; hora_inicio: string | null;
  cierra: string; monto: number; precio_lista: number; descuento: boolean; lleno: boolean;
  estado: "sin_inscripcion" | "pendiente" | "pagado";
}

const CAMPOS = "id, nombre, ciudad, sede, fecha, hora_inicio, cupo, precio, publicado, inscripciones_abiertas, inscripcion_cierra, equipo_sede_id, descuento_sede_pct";

/** Combines con inscripción en línea abierta, con el precio que le toca a ese atleta y su estado. */
export async function combinesParaAtleta(atletaId: string): Promise<OpcionCombine[]> {
  const sb = supabaseAdmin();
  const hoy = hoyMx();
  const [{ data: a }, { data: cs }, { data: mias }] = await Promise.all([
    sb.from("atletas").select("id, equipo_id, numero_documento").eq("id", atletaId).single(),
    sb.from("combines").select(CAMPOS).eq("publicado", true).eq("inscripciones_abiertas", true).gt("fecha", hoy).order("fecha"),
    sb.from("inscripciones").select("combine_id, estado_pago").eq("atleta_id", atletaId),
  ]);
  if (!a) return [];
  const abiertos = (cs ?? []).filter((c) => inscripcionAbierta(c as CombineVenta, hoy));
  const ids = abiertos.map((c) => c.id);
  const [{ data: lista }, { data: pagados }] = ids.length
    ? await Promise.all([
        sb.from("combine_lista_sede").select("combine_id").eq("numero_documento", a.numero_documento).in("combine_id", ids),
        sb.from("inscripciones").select("combine_id").eq("estado_pago", "Pagado").in("combine_id", ids),
      ])
    : [{ data: [] }, { data: [] }];
  const enLista = new Set((lista ?? []).map((l) => l.combine_id));
  const ocupados = new Map<string, number>();
  for (const p of pagados ?? []) ocupados.set(p.combine_id, (ocupados.get(p.combine_id) ?? 0) + 1);
  const mio = new Map((mias ?? []).map((i) => [i.combine_id, i.estado_pago]));
  return abiertos.map((c) => {
    const { monto, descuento } = precioPara(c as CombineVenta, a, enLista.has(c.id));
    const ep = mio.get(c.id);
    return {
      id: c.id, nombre: c.nombre, ciudad: c.ciudad, sede: c.sede, fecha: c.fecha, hora_inicio: c.hora_inicio,
      cierra: fechaCierre(c), monto, precio_lista: Number(c.precio), descuento,
      lleno: !!c.cupo && (ocupados.get(c.id) ?? 0) >= c.cupo,
      estado: ep === "Pagado" ? "pagado" : ep ? "pendiente" : "sin_inscripcion",
    };
  });
}
