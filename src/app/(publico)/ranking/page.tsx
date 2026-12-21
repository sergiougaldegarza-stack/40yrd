import Link from "next/link";
import { supabasePublico } from "@/lib/supabase/server";
import { estatura, fecha, resultado } from "@/lib/formato";
import { PRUEBAS, PRUEBAS_TIEMPO, type CodigoPrueba } from "@/lib/scoring";
import { Avatar, Encabezado, Medalla, Vacio } from "@/components/ui";
import { FiltrosRanking } from "./FiltrosRanking";

export const metadata = { title: "Ranking" };
const COLOR_AREA: Record<string, string> = { Velocidad: "#38bdf8", Agilidad: "#a78bfa", Fuerza: "#fb923c", Potencia: "#f472b6" };
const pos = (p: string) => p.replace("OL_", "OL ");

// Medidas corporales (Checo 2026-12-19): Ficha Combine más reciente, de mayor a menor.
const MEDIDAS = [
  { codigo: "estatura", nombre: "Estatura", columna: "estatura_pulg" },
  { codigo: "peso", nombre: "Peso", columna: "peso_lb" },
  { codigo: "brazo", nombre: "Brazo", columna: "brazo_pulg" },
  { codigo: "mano", nombre: "Mano", columna: "mano_pulg" },
  { codigo: "wingspan", nombre: "Wingspan", columna: "wingspan_pulg" },
] as const;
type Medida = (typeof MEDIDAS)[number];
const COLOR_MEDIDA = "var(--color-marca)";
const textoMedida = (m: Medida, v: number) => {
  if (m.codigo === "peso") return { valor: `${Math.round(v)} lb`, extra: `${Math.round(v * 0.4536)} kg` };
  const cm = `${(v * 2.54).toFixed(1)} cm`;
  if (m.codigo === "estatura") return { valor: estatura(v), extra: cm };
  return { valor: `${Number(v)}"`, extra: cm };
};

/** Ranking por prueba (Checo 2026-12-10, como su piloto Base44): mejor marca personal publicada de cada atleta en la prueba elegida. */
export default async function RankingPorPrueba({ searchParams }: PageProps<"/ranking">) {
  const sp = await searchParams;
  const medida = MEDIDAS.find((m) => m.codigo === String(sp.medida));
  const prueba = (PRUEBAS as readonly string[]).includes(String(sp.prueba)) ? (String(sp.prueba) as CodigoPrueba) : "40Y_DASH";
  const v = { prueba: medida ? "" : prueba, medida: medida?.codigo ?? "", posicion: String(sp.posicion ?? ""), liga: String(Number(sp.liga) || ""), equipo: String(Number(sp.equipo) || "") };
  const sb = supabasePublico();

  let qa = sb.from("v_atletas_publicos").select("id, nombre_completo, foto_path, pais, anio_nacimiento, posicion_principal, liga, equipo").limit(2000);
  if (v.posicion) qa = qa.eq("posicion_principal", v.posicion);
  if (v.liga) qa = qa.eq("liga_id", Number(v.liga));
  if (v.equipo) qa = qa.eq("equipo_id", Number(v.equipo));
  const [{ data: atletas }, { data: pruebas }, { data: posiciones }, { data: ligas }, { data: equipos }] = await Promise.all([
    qa,
    sb.from("pruebas").select("codigo, nombre, area").eq("activa", true).order("orden"),
    sb.from("posiciones").select("codigo, nombre").order("orden"),
    sb.from("ligas").select("id, nombre").order("nombre"),
    sb.from("equipos").select("id, liga_id, nombre").eq("aprobado", true).order("nombre"),
  ]);
  const ats = atletas ?? [];
  const { data: evs } = ats.length
    ? await sb.from("v_evaluaciones_publicas").select("id, atleta_id, combine, ciudad, fecha").eq("oficial", true).in("atleta_id", ats.map((a) => a.id))
    : { data: [] as { id: string; atleta_id: string; combine: string; ciudad: string; fecha: string }[] };
  if (medida) return <RankingMedidas medida={medida} v={v} atletas={ats} evs={evs ?? []} filtros={{ pruebas: pruebas ?? [], posiciones: posiciones ?? [], ligas: ligas ?? [], equipos: equipos ?? [] }} />;
  const { data: res } = evs?.length
    ? await sb.from("v_resultados_publicos").select("evaluacion_id, mejor, carga_mejor, reps_mejor, nivel").eq("prueba_codigo", prueba).eq("nr", false).not("mejor", "is", null).in("evaluacion_id", evs.map((e) => e.id))
    : { data: [] as { evaluacion_id: string; mejor: number; carga_mejor: number | null; reps_mejor: number | null; nivel: string | null }[] };

  const tiempo = PRUEBAS_TIEMPO.includes(prueba);
  type Res = NonNullable<typeof res>[number];
  // Bench Press (Checo 2026-12-10): ordenado por peso levantado (mayor carga arriba) y, a igual carga, por repeticiones.
  const con225 = (r: Res) => prueba === "BENCH_PRESS" && Number(r.carga_mejor) >= 225;
  const compara = (x: Res, y: Res) => {
    if (prueba === "BENCH_PRESS") return Number(y.carga_mejor) - Number(x.carga_mejor) || Number(y.reps_mejor) - Number(x.reps_mejor);
    return tiempo ? Number(x.mejor) - Number(y.mejor) : Number(y.mejor) - Number(x.mejor);
  };
  const evPorId = new Map((evs ?? []).map((e) => [e.id, e]));
  const mejor = new Map<string, { r: NonNullable<typeof res>[number]; ev: NonNullable<typeof evs>[number] }>();
  for (const r of res ?? []) {
    const ev = evPorId.get(r.evaluacion_id);
    if (!ev) continue;
    const act = mejor.get(ev.atleta_id);
    if (!act || compara(r, act.r) < 0) mejor.set(ev.atleta_id, { r, ev });
  }
  const filas = ats
    .filter((a) => mejor.has(a.id))
    .map((a) => ({ a, ...mejor.get(a.id)! }))
    .sort((x, y) => compara(x.r, y.r) || x.ev.fecha.localeCompare(y.ev.fecha))
    .slice(0, 100);

  const info = (pruebas ?? []).find((p) => p.codigo === prueba);
  const color = COLOR_AREA[info?.area ?? "Velocidad"];
  const marca = (f: (typeof filas)[number]) => resultado(prueba, Number(f.r.mejor), { carga: f.r.carga_mejor, reps: f.r.reps_mejor });

  return (
    <>
      <Encabezado icono="premio" etiqueta="Mejores marcas" titulo="Ranking" subtitulo={`Mejor marca personal publicada de cada atleta en ${info?.nombre ?? "la prueba"}. ${prueba === "BENCH_PRESS" ? "Ordenado por peso levantado; a igual peso, por repeticiones. 225 lb = estándar NFL." : tiempo ? "Gana el menor tiempo." : "Gana la mayor marca."}`} />
      <FiltrosRanking v={v} total={filas.length} medidas={MEDIDAS} pruebas={pruebas ?? []} posiciones={posiciones ?? []} ligas={ligas ?? []} equipos={equipos ?? []} colores={COLOR_AREA} />
      {filas.length === 0 ? (
        <Vacio icono="premio" titulo="Sin marcas con estos filtros" texto="Prueba con otra prueba u otros filtros." />
      ) : (
        <ol className="flex flex-col gap-2">
          {filas.map((f, i) => (
            <li key={f.a.id}>
              <Link href={`/atletas/${f.a.id}`} className="tarjeta group flex items-center gap-3 p-3 hover:border-marca md:gap-4 md:px-4" style={i < 3 ? { boxShadow: `inset 3px 0 0 ${color}` } : undefined}>
                <Medalla lugar={i + 1} />
                <Avatar nombre={f.a.nombre_completo} foto={f.a.foto_path} pais={f.a.pais} tam={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold group-hover:text-marca">{f.a.nombre_completo}</span>
                  <span className="block truncate text-xs text-suave"><span className="chip mr-1">{pos(f.a.posicion_principal)}</span>{[f.a.equipo, f.a.liga, `Nac. ${f.a.anio_nacimiento}`].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="hidden text-right text-xs text-suave md:block">Combine {f.ev.ciudad}<br />{fecha(f.ev.fecha)}</span>
                <span className="flex flex-col items-end">
                  <span className="num puntos min-w-24 text-right text-xl md:text-2xl" style={{ color }}>{marca(f)}</span>
                  {con225(f.r) && <span className="mt-0.5 rounded px-1.5 text-[10px] font-extrabold tracking-wider text-fondo" style={{ background: "var(--color-oro)" }}>225 LB · NFL</span>}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

type AtletaRk = { id: string; nombre_completo: string; foto_path: string | null; pais: string | null; anio_nacimiento: number | null; posicion_principal: string; liga: string | null; equipo: string | null };

/** Ranking por medida corporal: solo atletas con Resultados Oficiales; medida de su Ficha Combine más reciente. */
async function RankingMedidas({ medida, v, atletas, evs, filtros }: {
  medida: Medida; v: { prueba: string; medida: string; posicion: string; liga: string; equipo: string };
  atletas: AtletaRk[]; evs: { atleta_id: string }[];
  filtros: { pruebas: { codigo: string; nombre: string; area: string }[]; posiciones: { codigo: string; nombre: string }[]; ligas: { id: number; nombre: string }[]; equipos: { id: number; liga_id: number; nombre: string }[] };
}) {
  const conResultados = new Set(evs.map((e) => e.atleta_id));
  const ats = atletas.filter((a) => conResultados.has(a.id));
  const { data: meds } = ats.length
    ? await supabasePublico().from("v_medidas_publicas").select("atleta_id, estatura_pulg, peso_lb, brazo_pulg, mano_pulg, wingspan_pulg").in("atleta_id", ats.map((a) => a.id))
    : { data: [] as Record<string, number | string | null>[] };
  const valor = new Map((meds ?? []).map((m) => [m.atleta_id as string, m[medida.columna] == null ? null : Number(m[medida.columna])]));
  const filas = ats
    .map((a) => ({ a, v: valor.get(a.id) ?? null }))
    .filter((f): f is { a: AtletaRk; v: number } => f.v != null && f.v > 0)
    .sort((x, y) => y.v - x.v || x.a.nombre_completo.localeCompare(y.a.nombre_completo))
    .slice(0, 100);
  return (
    <>
      <Encabezado icono="premio" etiqueta="Medidas corporales" titulo="Ranking" subtitulo={`${medida.nombre}: medida tomada en la Ficha Combine más reciente de cada atleta. Ordenado de mayor a menor.`} />
      <FiltrosRanking v={v} total={filas.length} medidas={MEDIDAS} pruebas={filtros.pruebas} posiciones={filtros.posiciones} ligas={filtros.ligas} equipos={filtros.equipos} colores={COLOR_AREA} />
      {filas.length === 0 ? (
        <Vacio icono="premio" titulo="Sin medidas con estos filtros" texto="Prueba con otra medida u otros filtros." />
      ) : (
        <ol className="flex flex-col gap-2">
          {filas.map((f, i) => {
            const t = textoMedida(medida, f.v);
            return (
              <li key={f.a.id}>
                <Link href={`/atletas/${f.a.id}`} className="tarjeta group flex items-center gap-3 p-3 hover:border-marca md:gap-4 md:px-4" style={i < 3 ? { boxShadow: `inset 3px 0 0 ${COLOR_MEDIDA}` } : undefined}>
                  <Medalla lugar={i + 1} />
                  <Avatar nombre={f.a.nombre_completo} foto={f.a.foto_path} pais={f.a.pais} tam={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold group-hover:text-marca">{f.a.nombre_completo}</span>
                    <span className="block truncate text-xs text-suave"><span className="chip mr-1">{pos(f.a.posicion_principal)}</span>{[f.a.equipo, f.a.liga, `Nac. ${f.a.anio_nacimiento}`].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span className="flex flex-col items-end">
                    <span className="num puntos min-w-24 text-right text-xl md:text-2xl" style={{ color: COLOR_MEDIDA }}>{t.valor}</span>
                    <span className="text-xs text-suave">{t.extra}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
