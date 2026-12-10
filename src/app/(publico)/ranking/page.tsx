import Link from "next/link";
import { supabasePublico } from "@/lib/supabase/server";
import { fecha, resultado } from "@/lib/formato";
import { PRUEBAS, PRUEBAS_TIEMPO, type CodigoPrueba } from "@/lib/scoring";
import { Avatar, Encabezado, Medalla, Vacio } from "@/components/ui";
import { FiltrosRanking } from "./FiltrosRanking";

export const metadata = { title: "Ranking" };
const COLOR_AREA: Record<string, string> = { Velocidad: "#38bdf8", Agilidad: "#a78bfa", Fuerza: "#fb923c", Potencia: "#f472b6" };
const pos = (p: string) => p.replace("OL_", "OL ");

/** Ranking por prueba (Checo 2026-12-10, como su piloto Base44): mejor marca personal publicada de cada atleta en la prueba elegida. */
export default async function RankingPorPrueba({ searchParams }: PageProps<"/ranking">) {
  const sp = await searchParams;
  const prueba = (PRUEBAS as readonly string[]).includes(String(sp.prueba)) ? (String(sp.prueba) as CodigoPrueba) : "40Y_DASH";
  const v = { prueba, posicion: String(sp.posicion ?? ""), liga: String(Number(sp.liga) || ""), equipo: String(Number(sp.equipo) || "") };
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
    ? await sb.from("v_evaluaciones_publicas").select("id, atleta_id, combine, ciudad, fecha").in("atleta_id", ats.map((a) => a.id))
    : { data: [] as { id: string; atleta_id: string; combine: string; ciudad: string; fecha: string }[] };
  const { data: res } = evs?.length
    ? await sb.from("v_resultados_publicos").select("evaluacion_id, mejor, carga_mejor, reps_mejor, nivel").eq("prueba_codigo", prueba).eq("nr", false).not("mejor", "is", null).in("evaluacion_id", evs.map((e) => e.id))
    : { data: [] as { evaluacion_id: string; mejor: number; carga_mejor: number | null; reps_mejor: number | null; nivel: string | null }[] };

  const tiempo = PRUEBAS_TIEMPO.includes(prueba);
  type Res = NonNullable<typeof res>[number];
  // Bench Press (Checo 2026-12-10): primero quienes levantaron 225 lb (estándar NFL), por repeticiones;
  // después el resto por repeticiones equivalentes de su división.
  const con225 = (r: Res) => prueba === "BENCH_PRESS" && Number(r.carga_mejor) >= 225;
  const compara = (x: Res, y: Res) => {
    if (con225(x) !== con225(y)) return con225(x) ? -1 : 1;
    if (con225(x)) return Number(y.reps_mejor) - Number(x.reps_mejor);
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
      <Encabezado icono="premio" etiqueta="Mejores marcas" titulo="Ranking" subtitulo={`Mejor marca personal publicada de cada atleta en ${info?.nombre ?? "la prueba"}. ${prueba === "BENCH_PRESS" ? "Primero quienes levantaron 225 lb (estándar NFL); después, repeticiones según su división de peso." : tiempo ? "Gana el menor tiempo." : "Gana la mayor marca."}`} />
      <FiltrosRanking v={v} total={filas.length} pruebas={pruebas ?? []} posiciones={posiciones ?? []} ligas={ligas ?? []} equipos={equipos ?? []} colores={COLOR_AREA} />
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
