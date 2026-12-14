import "server-only";
import { supabasePublico } from "./supabase/server";
import type { Insignia } from "@/components/Insignias";
import { AREA_DE, type Area, type CodigoPrueba, type Nivel } from "./scoring";
import { normalizarHighlights } from "./highlights";

export interface FilaRanking {
  lugar: number; atleta_id: string; nombre_completo: string; foto_path: string | null; pais: string;
  edad: number; anio_nacimiento: number; posicion: string; liga: string | null; categoria: string | null; equipo: string | null;
  puntuacion: number; estrellas: number; num_nr: number; fecha: string; combine: string;
  club_225?: boolean;
  gold_standard?: boolean;
}

export async function ranking(limite = 25) {
  const { data } = await supabasePublico().from("v_ranking").select("*").order("lugar").limit(limite);
  return (data ?? []) as FilaRanking[];
}

export interface ResultadoPublico {
  evaluacion_id: string; prueba_codigo: CodigoPrueba; nr: boolean; mejor: number | null;
  carga_mejor: number | null; reps_mejor: number | null; estandar_valor: number | null;
  porcentaje: number | null; nivel: Nivel | null; estandar_superado: boolean;
}
export interface EvaluacionPublica {
  /** false = capturada en vivo con Field Record, aún sin Publicar. */
  oficial?: boolean;
  id: string; combine: string; ciudad: string; fecha: string; posicion: string;
  puntuacion: number; estrellas: number; num_nr: number; completa: boolean; levanto_225?: boolean;
  resultados: ResultadoPublico[];
}

/** Position Drills publicados (el Combine más reciente). */
export interface DrillsPublicos {
  combine: string; fecha: string; grupo: string; calificaciones: { drill: string; nivel: number | null }[];
  drills_total: number; drills_marcados: number; promedio: number; estrellas: number;
}

export async function perfilPublico(id: string) {
  const sb = supabasePublico();
  const { data: atleta } = await sb.from("v_atletas_publicos").select("*").eq("id", id).maybeSingle();
  if (!atleta) return null;
  const [{ data: evs }, { data: medidas }, { data: pruebas }, { data: rk }, { data: logros }, { data: drills }, { data: insignias }, { data: hl }] = await Promise.all([
    sb.from("v_evaluaciones_publicas").select("*").eq("atleta_id", id).order("fecha", { ascending: false }),
    sb.from("v_medidas_publicas").select("*").eq("atleta_id", id).maybeSingle(),
    sb.from("pruebas").select("codigo, nombre, area, orden").order("orden"),
    sb.from("v_ranking").select("lugar").eq("atleta_id", id).maybeSingle(),
    sb.from("v_logros_top25").select("evaluacion_id, lugar, ciudad, fecha").eq("atleta_id", id).order("lugar").order("fecha"),
    sb.from("v_drills_publicos").select("combine, fecha, grupo, calificaciones, drills_total, drills_marcados, promedio, estrellas").eq("atleta_id", id).order("fecha", { ascending: false }).limit(1),
    sb.from("v_insignias").select("prueba_codigo, mejor, umbral, combine, fecha").eq("atleta_id", id),
    sb.from("v_highlights_publicos").select("highlights_url").eq("atleta_id", id).maybeSingle(),
  ]);
  // Se vuelve a validar al mostrar: si un sitio sale de la lista permitida, el botón deja de aparecer.
  const linkHl = hl?.highlights_url ? normalizarHighlights(hl.highlights_url) : null;
  const ids = (evs ?? []).map((e) => e.id);
  const { data: res } = ids.length
    ? await sb.from("v_resultados_publicos").select("*").in("evaluacion_id", ids)
    : { data: [] as ResultadoPublico[] };
  const evaluaciones: EvaluacionPublica[] = (evs ?? []).map((e) => ({
    ...e,
    resultados: (res ?? []).filter((r) => r.evaluacion_id === e.id),
  }));
  return {
    atleta, evaluaciones, medidas, pruebas: pruebas ?? [], lugar: rk?.lugar as number | undefined,
    logros: (logros ?? []) as { evaluacion_id: string; lugar: number; ciudad: string; fecha: string }[],
    drills: (drills?.[0] ?? null) as DrillsPublicos | null,
    insignias: (insignias ?? []) as Insignia[],
    highlights: linkHl && "url" in linkHl ? linkHl.url : null,
  };
}

/** Récord personal: mejor resultado publicado en cada prueba (menor tiempo o mayor marca). */
export function recordsPersonales(evs: EvaluacionPublica[]) {
  const pr: Partial<Record<CodigoPrueba, { valor: number; fecha: string; evaluacion_id: string; carga?: number | null; reps?: number | null }>> = {};
  for (const e of evs) {
    for (const r of e.resultados) {
      if (r.nr || r.mejor == null) continue;
      const tiempo = AREA_DE[r.prueba_codigo] === "Velocidad" || AREA_DE[r.prueba_codigo] === "Agilidad";
      const act = pr[r.prueba_codigo];
      if (!act || (tiempo ? r.mejor < act.valor : r.mejor > act.valor))
        pr[r.prueba_codigo] = { valor: r.mejor, fecha: e.fecha, evaluacion_id: e.id, carga: r.carga_mejor, reps: r.reps_mejor };
    }
  }
  return pr;
}

export function porArea(res: ResultadoPublico[]) {
  const out = {} as Record<Area, number | null>;
  for (const a of ["Velocidad", "Agilidad", "Fuerza", "Potencia"] as Area[]) {
    const ps = res.filter((r) => AREA_DE[r.prueba_codigo] === a && !r.nr && r.porcentaje != null);
    out[a] = ps.length ? ps.reduce((s, r) => s + Number(r.porcentaje), 0) / ps.length : null;
  }
  return out;
}
