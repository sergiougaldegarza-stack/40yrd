import { EstrellasDrills } from "@/components/EstrellasDrills";
import { drillsDePosicion } from "@/lib/drills";
import { notFound } from "next/navigation";
import { perfilPublico, porArea, recordsPersonales } from "@/lib/datos";
import { Avatar, Estrellas, NivelPill, Seccion, Medalla } from "@/components/ui";
import { PlacaIcono, type NombreIcono } from "@/components/Icono";
const ICONO_AREA: Record<string, NombreIcono> = { Velocidad: "velocidad", Agilidad: "agilidad", Fuerza: "fuerza", Potencia: "potencia" };
import { Radar } from "@/components/Radar";
import { TalentCard } from "@/components/TalentCard";
import { PastillaCasco, SelloCasco } from "@/components/CascoDorado";
import { FilaInsignias, GoldStandard } from "@/components/Insignias";
import { BotonHighlights } from "@/components/Highlights";
import { BotonEscribir } from "@/components/BotonEscribir";
import { Suspense } from "react";
import { Evolucion, type SerieEvolucion } from "@/components/Evolucion";
import { estandar, estatura, fecha, fotoUrl, resultado } from "@/lib/formato";
import { AREA_DE, PRUEBAS_TIEMPO, type CodigoPrueba } from "@/lib/scoring";

const colorHex: Record<string, string> = { Velocidad: "#38bdf8", Agilidad: "#a78bfa", Fuerza: "#fb923c", Potencia: "#f472b6" };
const colorArea: Record<string, string> = { Velocidad: "var(--color-velocidad)", Agilidad: "var(--color-agilidad)", Fuerza: "var(--color-fuerza)", Potencia: "var(--color-potencia)" };

export default async function PerfilAtleta({ params }: PageProps<"/atletas/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const p = await perfilPublico(id);
  if (!p) notFound();
  const { atleta: a, evaluaciones, medidas, pruebas, lugar, logros, drills, insignias, highlights } = p;
  const gold = insignias.length >= 5;
  const ultima = evaluaciones[0];
  const anterior = evaluaciones[1];
  // Talent Card: solo con Resultados Oficiales (después de Publicar y de actualizar el TOP 25).
  const tc = evaluaciones.find((e) => e.oficial !== false);
  // Talent Card: holográfica si ESA evaluación entró al TOP 25 (queda para siempre); el reverso muestra su mejor logro.
  const mejorLogro = logros[0];
  const pr = recordsPersonales(evaluaciones);
  // Casco Dorado (Checo 2026-12-11): la prueba superó en el último Combine el récord personal anterior.
  const prPrevio = recordsPersonales(evaluaciones.slice(1));
  const esCasco = (c: CodigoPrueba) => evaluaciones.length > 1 && pr[c]?.evaluacion_id === ultima?.id && !!prPrevio[c];
  const cascos = pruebas.filter((pz) => esCasco(pz.codigo as CodigoPrueba)).length;
  // Evolución por prueba: una marca por Combine, del más antiguo al más reciente.
  const cronologico = [...evaluaciones].reverse();
  const series: SerieEvolucion[] = pruebas.map((pz) => {
    const c = pz.codigo as CodigoPrueba;
    const tiempo = PRUEBAS_TIEMPO.includes(c);
    let mejor: number | null = null;
    const puntos = cronologico.flatMap((e) => {
      const r = e.resultados.find((x) => x.prueba_codigo === c);
      if (!r || r.nr || r.mejor == null) return [];
      const v = Number(r.mejor);
      const casco = mejor != null && (tiempo ? v < mejor : v > mejor);
      if (mejor == null || (tiempo ? v < mejor : v > mejor)) mejor = v;
      return [{ fecha: e.fecha, etiquetaFecha: fecha(e.fecha), combine: e.combine, valor: v, casco, texto: resultado(c, v, { carga: r.carga_mejor, reps: r.reps_mejor }) }];
    });
    const est = ultima?.resultados.find((x) => x.prueba_codigo === c)?.estandar_valor ?? null;
    return { codigo: c, nombre: pz.nombre, color: colorHex[AREA_DE[c]], tiempo, estandar: c === "BENCH_PRESS" ? null : est, estandarTexto: est != null ? estandar(c, est) : null, puntos };
  }).filter((z) => z.puntos.length > 0);
  const drillsPos = drillsDePosicion(a.posicion_principal);
  const nombrePrueba = Object.fromEntries(pruebas.map((x) => [x.codigo, x.nombre]));
  const medidasLista = [
    { etiqueta: "Estatura", valor: estatura(medidas?.estatura_pulg) },
    { etiqueta: "Peso", valor: medidas ? `${Math.round(medidas.peso_lb)} lb` : "—" },
    { etiqueta: "Largo de brazo", corta: "Brazo", valor: medidas?.brazo_pulg ? `${medidas.brazo_pulg}"` : "—" },
    { etiqueta: "Tamaño de mano", corta: "Mano", valor: medidas?.mano_pulg ? `${medidas.mano_pulg}"` : "—" },
    { etiqueta: "Wingspan", valor: medidas?.wingspan_pulg ? `${medidas.wingspan_pulg}"` : "—" },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Encabezado del jugador, estilo ficha de reclutamiento */}
      <section className="portada relative overflow-hidden rounded-2xl border border-borde p-5 md:p-8">
        <div className="relative flex flex-col items-center gap-5 text-center lg:flex-row lg:text-left">
          <span className="rounded-full p-1 shadow-[0_0_30px_-6px_var(--color-marca)]" style={{ background: "linear-gradient(140deg, var(--color-marca), transparent)" }}>
            <Avatar nombre={a.nombre_completo} foto={a.foto_path} pais={a.pais} tam={112} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.2em] text-marca">{[a.liga, a.categoria].filter(Boolean).join(" · ") || "Atleta"}</p>
            <div className="flex items-center justify-center gap-3 lg:justify-start"><h1 className="min-w-0 titulo text-3xl italic leading-none [overflow-wrap:anywhere] sm:text-4xl xl:text-5xl" style={{ fontWeight: 800 }}>{a.nombre_completo}</h1>{gold && <GoldStandard tam={52} />}</div>
            <FilaInsignias insignias={insignias} />
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm lg:justify-start">
              <span className="-skew-x-12 rounded bg-marca px-2.5 py-0.5 font-extrabold text-fondo"><span className="inline-block skew-x-12">{[a.posicion_principal, a.posicion_secundaria].filter(Boolean).join(" / ").replaceAll("OL_", "OL ")}</span></span>
              <span className="font-semibold uppercase tracking-wide">{a.equipo ?? "Sin equipo"}</span>
              <span className="text-suave">· Nac. {a.anio_nacimiento}</span>
              {highlights && <BotonHighlights url={highlights} />}
              <Suspense fallback={null}><BotonEscribir atletaId={a.id} /></Suspense>
            </div>
            {cascos > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                {cascos > 0 && (
                  <p className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-bold" style={{ borderColor: "rgb(245 197 66 / .5)", background: "rgb(15 23 42 / .7)" }}>
                    <SelloCasco tam={24} />{cascos} {cascos === 1 ? "Casco Dorado" : "Cascos Dorados"} en {ultima.combine}
                  </p>
                )}
              </div>
            )}
          </div>
          {ultima && (
            <div className="flex shrink-0 items-center gap-4 rounded-xl border border-marca/40 bg-fondo/70 px-5 py-3">
              {lugar && <Medalla lugar={lugar} tam="lg" />}
              <div className="text-center">
                <p className="num puntos text-5xl leading-none text-marca">{ultima.completa && ultima.puntuacion != null ? Number(ultima.puntuacion).toFixed(1) : "—"}</p>
                {ultima.completa && <Estrellas n={ultima.estrellas} tam="text-lg" />}
                {lugar && <p className="text-[11px] font-bold uppercase tracking-wider text-suave">Lugar {lugar} general</p>}
              </div>
            </div>
          )}
        </div>
      </section>

      {tc && (
        <TalentCard d={{
          nombre: a.nombre_completo, foto: fotoUrl(a.foto_path), posicion: a.posicion_principal, equipo: a.equipo, liga: a.liga,
          categoria: a.categoria, combine: tc.combine, ciudad: tc.ciudad, anio: new Date(tc.fecha).getFullYear(),
          puntuacion: Number(tc.puntuacion), estrellas: tc.estrellas, lugar, ruta: `/atletas/${id}`,
          holo: !!tc && logros.some((l) => l.evaluacion_id === tc.id), insignias,
          logro: mejorLogro ? { lugar: mejorLogro.lugar, combine: `Combine ${mejorLogro.ciudad} ${new Date(mejorLogro.fecha).getFullYear()}` } : undefined, medidas: medidasLista.map((m) => ({ etiqueta: m.corta ?? m.etiqueta, valor: m.valor })),
          pruebas: tc.resultados.sort((x, y) => (pruebas.findIndex((q) => q.codigo === x.prueba_codigo) - pruebas.findIndex((q) => q.codigo === y.prueba_codigo))).map((r) => ({
            nombre: nombrePrueba[r.prueba_codigo], valor: r.nr ? "SD" : resultado(r.prueba_codigo, r.mejor, { carga: r.carga_mejor, reps: r.reps_mejor }),
            porcentaje: r.porcentaje, nivel: r.nivel,
          })),
        }} />
      )}

      <section className="tarjeta grid grid-cols-5 divide-x divide-borde overflow-hidden text-center">
        {medidasLista.map((m) => <div key={m.etiqueta} className="px-1 py-3"><p className="text-[10px] font-bold uppercase tracking-wider text-suave">{m.etiqueta}</p><p className="num puntos mt-0.5 text-lg md:text-xl">{m.valor}</p></div>)}
      </section>

      {ultima && (
        <section>
          <Seccion titulo={`Resultados · ${ultima.combine}`} icono="pruebas"><span className="text-xs text-suave">{fecha(ultima.fecha)}</span></Seccion>
          <div className="grid items-start gap-3 md:grid-cols-2">
            {pruebas.map((pz) => {
              const r = ultima.resultados.find((x) => x.prueba_codigo === pz.codigo);
              if (!r) return null;
              const codigo = pz.codigo as CodigoPrueba;
              const prev = anterior?.resultados.find((x) => x.prueba_codigo === codigo);
              let tendencia: "↑" | "↓" | "=" | null = null;
              if (prev && !prev.nr && !r.nr && prev.mejor != null && r.mejor != null) {
                const mejoro = PRUEBAS_TIEMPO.includes(codigo) ? r.mejor < prev.mejor : r.mejor > prev.mejor;
                tendencia = r.mejor === prev.mejor ? "=" : mejoro ? "↑" : "↓";
              }
              const esPR = esCasco(codigo);
              const antes = prPrevio[codigo];
              return (
                <div key={codigo} className="tarjeta relative flex items-center justify-between gap-3 overflow-hidden p-4"
                  style={esPR ? { borderColor: "rgb(245 197 66 / .55)", boxShadow: "0 0 0 1px rgb(245 197 66 / .25), 0 10px 30px -12px rgb(245 197 66 / .55)" } : undefined}>
                  <span className="absolute inset-y-0 left-0 w-1" style={{ background: colorArea[AREA_DE[codigo]] }} />
                  <div className="flex items-start gap-3">
                    <PlacaIcono nombre={ICONO_AREA[AREA_DE[codigo]]} tam={38} />
                    <div>
                    <p className="font-bold">{pz.nombre}</p>
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: colorArea[AREA_DE[codigo]] }}>{AREA_DE[codigo]}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {esPR && <PastillaCasco />}
                      {r.estandar_superado && <span className="rounded-full border border-excelente px-2 py-0.5 text-[11px] font-semibold text-excelente">Estándar superado</span>}
                    </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="num puntos flex items-center justify-end gap-2 whitespace-nowrap text-2xl">
                      {esPR && <SelloCasco tam={28} />}
                      {r.nr ? <span className="text-nr" title="Sin dato">SD</span> : resultado(codigo, r.mejor, { carga: r.carga_mejor, reps: r.reps_mejor })}
                      {tendencia && <span className={`ml-1 text-base ${tendencia === "↑" ? "text-excelente" : tendencia === "↓" ? "text-bajo" : "text-suave"}`} title="Contra el Combine anterior">{tendencia}</span>}
                    </p>
                    <p className="num text-xs text-suave">Estándar {estandar(codigo, r.estandar_valor)}</p>
                    {esPR && antes && <p className="num text-xs" style={{ color: "#f5c542" }}>Antes {resultado(codigo, antes.valor, { carga: antes.carga, reps: antes.reps })}</p>}
                    <NivelPill nivel={r.nivel} porcentaje={r.porcentaje} />
                  </div>
                </div>
              );
            })}
            {/* 8ª prueba (Checo 2026-12-10): Position Drills tiene sus propias estrellas 1–5 (verde aqua), aparte de las del Combine; vacías mientras esté pendiente. */}
            <details className="tarjeta group/pd relative self-start overflow-hidden p-4">
              <span className="absolute inset-y-0 left-0 w-1 bg-marca" />
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 marker:hidden">
                <div className="flex items-start gap-3">
                  <PlacaIcono nombre="pruebas" tam={38} />
                  <div>
                    <p className="font-bold">Position Drills</p>
                    <p className="text-xs font-semibold uppercase tracking-wider text-marca">Técnica · {drills ? drills.grupo.replace("-", "/") : drillsPos?.grupo ?? ""}</p>
                    <p className="mt-1 text-[11px] font-semibold text-marca"><span className="mr-1 inline-block transition-transform group-open/pd:rotate-90">›</span>Ver cada drill</p>
                  </div>
                </div>
                <div className="text-right">
                  <EstrellasDrills valor={drills?.estrellas ?? null} className="text-2xl" />
                  {drills ? (
                    <>
                      <p className="num text-sm font-bold">{Number(drills.promedio).toFixed(1)} <span className="text-xs font-normal text-suave">/ 5 · {drills.drills_marcados} de {drills.drills_total} drills</span></p>
                      <span className="inline-block rounded-full px-2 py-0.5 text-xs font-semibold text-suave" style={{ background: "rgb(148 163 184 / .12)" }}>Aparte de las estrellas del Combine</span>
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-suave">Lo califica un coach de posición</p>
                      <span className="inline-block rounded-full px-2 py-0.5 text-xs font-semibold text-suave" style={{ background: "rgb(148 163 184 / .12)" }}>Pendiente · aparte de las estrellas del Combine</span>
                    </>
                  )}
                </div>
              </summary>
              <ul className="mt-3 flex flex-col gap-2 border-t border-borde pt-3 text-sm">
                {(drills ? drills.calificaciones.map((c) => ({ nombre: c.drill, nivel: c.nivel, desc: drillsPos?.drills.find((d) => d.nombre === c.drill)?.desc }))
                         : (drillsPos?.drills ?? []).map((d) => ({ nombre: d.nombre, nivel: null as number | null, desc: d.desc }))).map((d) => (
                  <li key={d.nombre} className="flex items-center justify-between gap-3">
                    <span title={d.desc}>{d.nombre}</span>
                    {drills && d.nivel == null ? <span className="text-xs text-suave">No realizado</span> : <EstrellasDrills valor={d.nivel} className="shrink-0 text-sm" />}
                  </li>
                ))}
                {!drills && !drillsPos && <li className="text-xs text-suave">Sin drills definidos para esta posición.</li>}
              </ul>
            </details>
          </div>
        </section>
      )}

      {ultima && (
        <section className="grid gap-4 md:grid-cols-2">
          <div className="tarjeta p-4">
            <Seccion titulo="Puntuación por área" icono="puntuacion" />
            <p className="mb-2 text-xs text-suave">Informativa: no cambia la puntuación ni las estrellas.</p>
            <Radar valores={porArea(ultima.resultados)} />
          </div>
          <div className="tarjeta p-4">
            <Seccion titulo="Récords personales" icono="premio" />
            <ul className="flex flex-col gap-2 text-sm">
              {pruebas.map((pz) => {
                const v = pr[pz.codigo as CodigoPrueba];
                return <li key={pz.codigo} className="flex items-center justify-between gap-2"><span className="flex items-center gap-2">{esCasco(pz.codigo as CodigoPrueba) ? <SelloCasco tam={20} /> : <span className="inline-block w-5" />}{pz.nombre}</span><span className="num text-suave">{v ? `${resultado(pz.codigo, v.valor, { carga: v.carga, reps: v.reps })} · ${fecha(v.fecha)}` : "—"}</span></li>;
              })}
            </ul>
          </div>
        </section>
      )}

      {evaluaciones.length > 1 && series.length > 0 && (
        <section className="tarjeta p-4">
          <Seccion titulo="Evolución por prueba" icono="pruebas" />
          <Evolucion series={series} />
        </section>
      )}

      {evaluaciones.length > 1 && (
        <section className="tarjeta p-4">
          <Seccion titulo="Historial de Combines" icono="combines" />
          <ul className="flex flex-col gap-2 text-sm">
            {evaluaciones.map((e) => (
              <li key={e.id} className="flex items-center justify-between"><span>{e.combine} · {fecha(e.fecha)}</span><span className="num flex items-center gap-2">{Number(e.puntuacion).toFixed(1)} <Estrellas n={e.estrellas} tam="text-xs" /></span></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
