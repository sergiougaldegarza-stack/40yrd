import "server-only";
import { SELECT_CONSENTIMIENTO, tieneConsentimiento } from "./consentimiento";
import { supabaseAdmin } from "./supabase/server";
import { alertasFila, calcularFila, estadoFila, estaturaDeFila, type FilaCaptura } from "./captura";
import { aplicaBench, type CodigoPrueba, type Intento, POSICIONES } from "./scoring";

type Admin = ReturnType<typeof supabaseAdmin>;

export async function mapaEstandares(sb: Admin) {
  const { data } = await sb.from("estandares").select("id, grupo_posicion, prueba_codigo, valor_100").eq("activo", true);
  return new Map((data ?? []).map((e) => [`${e.grupo_posicion}|${e.prueba_codigo}`, { id: e.id as number, valor: Number(e.valor_100) }]));
}

/** Promedio de Position Drills PUBLICADO del atleta en ese Combine (suma el 10 %, Checo 2026-12-18). */
export async function drillsPublicados(sb: Admin, atletaId: string, combineId: string): Promise<number | null> {
  const { data } = await sb.from("drills_evaluaciones").select("promedio").eq("atleta_id", atletaId).eq("combine_id", combineId).eq("estado", "publicada").maybeSingle();
  return data?.promedio != null ? Number(data.promedio) : null;
}

const txt = (v: Intento) => (v == null ? null : String(v));

export interface ResultadoCarga {
  fila: number; folio: string | null; nombre: string; documento: string;
  estado: string; alertas: string[]; guardada: boolean; puntuacion?: number; estrellas?: number;
}

/**
 * Guarda una fila de la plantilla como evaluación en Borrador (con su Ficha Combine).
 * Si la evaluación del atleta en este Combine ya fue enviada o publicada, no se toca.
 */
export async function guardarFila(sb: Admin, combineId: string, f: FilaCaptura, usuarioId: string,
  estandares: Map<string, { id: number; valor: number }>, duplicados: Set<string>, confirmados: string[] = []): Promise<ResultadoCarga> {
  const base = { fila: f.fila, folio: f.folio, nombre: f.nombre, documento: f.numero_documento, guardada: false };
  const { data: atleta } = await sb.from("atletas").select(`id, consentimiento_path, liga_id, categoria_id, equipo_id, activo, fecha_nacimiento, ${SELECT_CONSENTIMIENTO}`).eq("numero_documento", f.numero_documento).maybeSingle();
  if (!atleta) return { ...base, estado: "REVISAR", alertas: ["Atleta sin Pre-registro en la plataforma (revisa el documento)"] };
  if (!atleta.activo) return { ...base, estado: "REVISAR", alertas: ["El atleta está desactivado"] };

  const { data: previa } = await sb.from("evaluaciones").select("id, estado").eq("atleta_id", atleta.id).eq("combine_id", combineId).maybeSingle();
  if (previa && previa.estado !== "borrador")
    return { ...base, estado: previa.estado === "publicada" ? "Publicada" : "Enviada", alertas: ["Ya se envió a publicación: no se modifica"] };

  // Bench Press solo desde 15 años cumplidos el día del Combine (Checo 2026-12-18).
  const { data: comb } = await sb.from("combines").select("fecha").eq("id", combineId).maybeSingle();
  f.bench_aplica = aplicaBench(atleta.fecha_nacimiento, comb?.fecha);
  f.drills_promedio = await drillsPublicados(sb, atleta.id, combineId);

  // El consentimiento real es el que está cargado en la plataforma
  f.consentimiento = tieneConsentimiento(atleta) ? "Sí" : "No";
  const alertas = alertasFila(f, duplicados, new Set(confirmados));
  if (f.consentimiento !== "Sí" && !alertas.some((a) => a.includes("consentimiento"))) alertas.push("Aviso: sin consentimiento, no se publicará");
  const estado = estadoFila(alertas);
  const posicionValida = !!f.posicion && (POSICIONES as readonly string[]).includes(f.posicion);

  // Ficha Combine (una por atleta y Combine; se corrige el mismo día mientras está en Borrador)
  let fichaId: string | null = null;
  const estatura = estaturaDeFila(f);
  if (estatura != null && f.peso != null) {
    const ficha = { atleta_id: atleta.id, combine_id: combineId, estatura_pulg: estatura, peso_lb: f.peso, brazo_pulg: f.brazo, mano_pulg: f.mano, wingspan_pulg: f.wingspan, ...(usuarioId ? { capturo_id: usuarioId } : {}) };
    const { data, error } = await sb.from("fichas_combine").upsert(ficha, { onConflict: "atleta_id,combine_id" }).select("id").single();
    if (error) alertas.push(`Aviso: no se guardó la Ficha Combine (${error.message})`);
    fichaId = data?.id ?? null;
  }
  if (!posicionValida) return { ...base, estado: "REVISAR", alertas };

  const resumen = calcularFila(f, estandares); // sin peso, el Bench queda como faltante
  const evaluacion = {
    atleta_id: atleta.id, combine_id: combineId, ficha_id: fichaId, estado: "borrador" as const,
    posicion: f.posicion!, liga_id: atleta.liga_id, categoria_id: atleta.categoria_id, equipo_id: atleta.equipo_id, peso_lb: f.peso,
    puntuacion: resumen.puntuacion ?? null, estrellas: resumen.estrellas ?? null, num_nr: resumen.numNR ?? null,
    num_excelente: resumen.numExcelente ?? null, completa: resumen.completa, bench_hecho: resumen.benchHecho ?? null,
    levanto_225: resumen.levanto225 ?? null, estado_captura: estado, alertas, confirmados,
    folio_atleta: f.folio ? Number(f.folio) || null : null, observaciones: f.observaciones, motivo_sd: f.motivo_sd ?? null, ...(usuarioId ? { cargada_por: usuarioId, cargada_en: new Date().toISOString() } : {}),
  };
  const { data: ev, error } = await sb.from("evaluaciones").upsert(evaluacion, { onConflict: "atleta_id,combine_id" }).select("id").single();
  if (error || !ev) return { ...base, estado: "REVISAR", alertas: [...alertas, "No se pudo guardar: " + (error?.message ?? "")] };

  const intentosDe = (c: CodigoPrueba) => (c === "BENCH_PRESS" ? [null, null] : f.intentos[c as keyof typeof f.intentos]);
  const filasRes = resumen.pruebas.map((p) => {
    const [i1, i2] = intentosDe(p.codigo);
    const extra = p as typeof p & { estandar_id: number; estandar_valor: number };
    return {
      evaluacion_id: ev.id, prueba_codigo: p.codigo, prueba_version: 1,
      intento1: txt(i1), intento2: txt(i2),
      bench_carga1: p.codigo === "BENCH_PRESS" ? txt(f.bench[0].carga) : null, bench_reps1: p.codigo === "BENCH_PRESS" ? txt(f.bench[0].reps) : null,
      bench_carga2: p.codigo === "BENCH_PRESS" ? txt(f.bench[1].carga) : null, bench_reps2: p.codigo === "BENCH_PRESS" ? txt(f.bench[1].reps) : null,
      nr: p.nr, faltante: p.faltante, mejor: p.mejor, division: p.division ?? null, carga_ref: p.cargaRef ?? null,
      carga_mejor: p.cargaMejor ?? null, reps_mejor: p.repsMejor ?? null,
      estandar_id: extra.estandar_id, estandar_valor: extra.estandar_valor,
      porcentaje: p.nr || p.faltante ? null : p.porcentaje, nivel: p.faltante ? null : p.nivel, estandar_superado: p.estandarSuperado,
    };
  });
  await sb.from("resultados").delete().eq("evaluacion_id", ev.id);
  if (filasRes.length) await sb.from("resultados").insert(filasRes);
  return { ...base, estado, alertas, guardada: true, puntuacion: resumen.puntuacion, estrellas: resumen.estrellas };
}

/** Reconstruye la fila de captura desde lo guardado, para corregir en pantalla. */
export async function filaDesdeEvaluacion(sb: Admin, evaluacionId: string): Promise<{ fila: FilaCaptura; combineId: string; confirmados: string[] } | null> {
  const { data: ev } = await sb.from("evaluaciones")
    .select(`*, atletas(numero_documento, tipo_documento, nombre_completo, consentimiento_path, fecha_nacimiento, ${SELECT_CONSENTIMIENTO}), combines(fecha), fichas_combine(*), resultados(*)`)
    .eq("id", evaluacionId).maybeSingle();
  if (!ev) return null;
  const a = ev.atletas as { numero_documento: string; tipo_documento: string; nombre_completo: string; consentimiento_path: string | null; fecha_nacimiento: string | null; consentimientos: { tipo: string; revocado_en: string | null }[] | null };
  const fi = ev.fichas_combine as { estatura_pulg: number; peso_lb: number; brazo_pulg: number | null; mano_pulg: number | null; wingspan_pulg: number | null } | null;
  const res = (ev.resultados ?? []) as { prueba_codigo: string; intento1: string | null; intento2: string | null; bench_carga1: string | null; bench_reps1: string | null; bench_carga2: string | null; bench_reps2: string | null }[];
  const pi = (v: string | null): Intento => (v == null ? null : v === "F" || v === "NR" ? v : Number(v));
  const par = (c: string) => { const r = res.find((x) => x.prueba_codigo === c); return [pi(r?.intento1 ?? null), pi(r?.intento2 ?? null)] as [Intento, Intento]; };
  const b = res.find((x) => x.prueba_codigo === "BENCH_PRESS");
  const est = fi ? Number(fi.estatura_pulg) : null;
  const pies = est != null ? Math.floor(est / 12) : null;
  const pulgTot = est != null ? est - (pies ?? 0) * 12 : null;
  return {
    combineId: ev.combine_id,
    confirmados: ev.confirmados ?? [],
    fila: {
      fila: 0, folio: ev.folio_atleta ? String(ev.folio_atleta) : null, tipo_documento: a.tipo_documento, numero_documento: a.numero_documento,
      nombre: a.nombre_completo, posicion: ev.posicion, categoria: null, consentimiento: tieneConsentimiento(a) ? "Sí" : "No", pago: "Pagado",
      estatura_pies: pies, estatura_pulg: pulgTot != null ? Math.floor(pulgTot) : null, estatura_fracc: pulgTot != null ? Math.round((pulgTot - Math.floor(pulgTot)) * 1000) / 1000 : null,
      peso: fi ? Number(fi.peso_lb) : null, brazo: fi?.brazo_pulg != null ? Number(fi.brazo_pulg) : null, mano: fi?.mano_pulg != null ? Number(fi.mano_pulg) : null, wingspan: fi?.wingspan_pulg != null ? Number(fi.wingspan_pulg) : null,
      intentos: { "10Y_SPLIT": par("10Y_SPLIT"), "40Y_DASH": par("40Y_DASH"), "20Y_SHUTTLE": par("20Y_SHUTTLE"), "3CONE_DRILL": par("3CONE_DRILL"), VERTICAL_JUMP: par("VERTICAL_JUMP"), BROAD_JUMP: par("BROAD_JUMP") },
      bench: [{ carga: pi(b?.bench_carga1 ?? null), reps: pi(b?.bench_reps1 ?? null) }, { carga: pi(b?.bench_carga2 ?? null), reps: pi(b?.bench_reps2 ?? null) }],
      observaciones: ev.observaciones,
      motivo_sd: ev.motivo_sd ?? null,
      bench_aplica: aplicaBench(a.fecha_nacimiento, (ev.combines as { fecha: string } | null)?.fecha),
      drills_promedio: await drillsPublicados(sb, ev.atleta_id, ev.combine_id),
    },
  };
}

/** Recalcula una evaluación (Borrador: se vuelve a guardar; Enviada o Publicada: solo puntuación, niveles y estrellas). */
export async function recalcularEvaluacion(sb: Admin, evaluacionId: string, estandares: Map<string, { id: number; valor: number }>, posicion?: string) {
  const { data: ev } = await sb.from("evaluaciones").select("estado").eq("id", evaluacionId).maybeSingle();
  const actual = await filaDesdeEvaluacion(sb, evaluacionId);
  if (!ev || !actual) throw new Error(`No se pudo leer la evaluación ${evaluacionId}`);
  if (posicion) actual.fila.posicion = posicion;
  if (ev.estado === "borrador") {
    await guardarFila(sb, actual.combineId, actual.fila, "", estandares, new Set(), actual.confirmados);
    return;
  }
  const r = calcularFila(actual.fila, estandares);
  const { error } = await sb.rpc("aplicar_recalculo", {
    p_evaluacion: evaluacionId,
    p_evaluacion_datos: { posicion: actual.fila.posicion, puntuacion: r.puntuacion, estrellas: r.estrellas, num_nr: r.numNR, num_excelente: r.numExcelente, completa: r.completa },
    p_resultados: r.pruebas.map((p) => {
      const x = p as typeof p & { estandar_id: number; estandar_valor: number };
      return { prueba_codigo: p.codigo, porcentaje: p.nr || p.faltante ? "" : p.porcentaje, nivel: p.faltante ? "" : p.nivel, estandar_id: x.estandar_id, estandar_valor: x.estandar_valor, estandar_superado: p.estandarSuperado };
    }),
  });
  if (error) throw new Error(`Recálculo: ${error.message}`);
}

/** Recalcula todas las evaluaciones de un atleta con la posición indicada. */
export async function recalcularAtleta(sb: Admin, atletaId: string, posicion: string) {
  const estandares = await mapaEstandares(sb);
  const { data: evs } = await sb.from("evaluaciones").select("id").eq("atleta_id", atletaId);
  for (const ev of evs ?? []) await recalcularEvaluacion(sb, ev.id, estandares, posicion);
}

/** Al publicar Position Drills: la evaluación del Combine de cada atleta suma su 10 %. */
export async function recalcularPorDrills(sb: Admin, combineId: string, atletaIds: string[]) {
  if (!atletaIds.length) return 0;
  const estandares = await mapaEstandares(sb);
  const { data: evs } = await sb.from("evaluaciones").select("id").eq("combine_id", combineId).in("atleta_id", atletaIds);
  for (const ev of evs ?? []) await recalcularEvaluacion(sb, ev.id, estandares);
  return evs?.length ?? 0;
}
