import { EstrellasDrills } from "@/components/EstrellasDrills";
import { INDEXAR } from "@/lib/seo";
import { ChevronDown } from "lucide-react";
import { PlacaIcono, type NombreIcono } from "@/components/Icono";
import { supabasePublico } from "@/lib/supabase/server";
import { Encabezado } from "@/components/ui";
import { DRILLS_DEFENSIVOS, DRILLS_OFENSIVOS, graficoDrill, type GrupoDrills } from "@/lib/drills";

export const metadata = { title: "Pruebas", robots: INDEXAR };
const colorArea: Record<string, string> = { Velocidad: "var(--color-velocidad)", Agilidad: "var(--color-agilidad)", Fuerza: "var(--color-fuerza)", Potencia: "var(--color-potencia)" };
const iconoArea: Record<string, NombreIcono> = { Velocidad: "velocidad", Agilidad: "agilidad", Fuerza: "fuerza", Potencia: "potencia" };
const unidad: Record<string, string> = { s: "segundos", in: "pulgadas", reps: "repeticiones y libras" };

export default async function Pruebas() {
  const { data } = await supabasePublico().from("pruebas").select("*").eq("activa", true).order("orden");
  return (
    <>
      <Encabezado icono="pruebas" etiqueta="Combine 40 YRD" titulo="Pruebas" subtitulo="El 40 YRD Combine mide 7 pruebas con 2 intentos, cuenta la mejor válida. Los Position Drills se evalúan por un Coach." />
      <div className="grid items-start gap-4 md:grid-cols-2">
        {(data ?? []).map((p) => (
          <details key={p.codigo} className="tarjeta group p-5 transition-colors hover:border-[var(--area)]" style={{ borderTop: `3px solid ${colorArea[p.area]}`, ["--area" as string]: colorArea[p.area] }}>
            <Resumen titulo={p.nombre} icono={iconoArea[p.area] ?? "pruebas"} chip={p.area} color={colorArea[p.area]}
              detalle={`${unidad[p.unidad]} · ${p.intentos} intentos · ${p.menor_es_mejor ? "gana el menor tiempo" : "gana la mayor marca"}`} />
            <dl className="mt-4 flex flex-col gap-2 border-t border-borde pt-4 text-sm">
              <div><dt className="font-semibold" style={{ color: colorArea[p.area] }}>Qué mide</dt><dd>{p.que_mide}</dd></div>
              <div><dt className="font-semibold" style={{ color: colorArea[p.area] }}>Cómo se ejecuta</dt><dd>{p.como_se_ejecuta}</dd></div>
              <div><dt className="font-semibold" style={{ color: colorArea[p.area] }}>Técnica recomendada</dt><dd>{p.tecnica}</dd></div>
              {p.codigo === "BENCH_PRESS" && (
                <div className="mt-1 rounded-lg border px-3 py-2" style={{ borderColor: colorArea[p.area] }}>
                  <dt className="font-semibold" style={{ color: colorArea[p.area] }}>Nota</dt>
                  <dd>Exclusiva para atletas de <b>15 años o mayores</b>, cumplidos al 31 de diciembre del año del Combine.</dd>
                </div>
              )}
            </dl>
          </details>
        ))}
        <PositionDrills />
      </div>
    </>
  );
}

/** 8ª prueba: Position Drills (Checo 2026-12-10). 3 drills por posición con su gráfico; suma el 10 %. */
function PositionDrills() {
  const lado = (titulo: string, grupos: GrupoDrills[]) => (
    <div>
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-suave">{titulo}</h3>
      <ul className="flex flex-col gap-3">
        {grupos.map((g) => (
          <li key={g.posicion} className="flex gap-3">
            <span className="titulo h-fit w-14 shrink-0 rounded-md bg-marca/15 px-2 py-0.5 text-center text-xs text-marca">{g.posicion}</span>
            <div className="flex min-w-0 flex-col gap-1">
              {g.drills.map((d, i) => (
                <details key={d.nombre} className="group/drill text-sm">
                  <summary className="cursor-pointer list-none font-semibold marker:hidden hover:text-marca">
                    <span className="mr-1 inline-block text-marca transition-transform group-open/drill:rotate-90">›</span>{d.nombre}
                  </summary>
                  <p className="mt-1 pl-3 text-xs text-suave">{d.desc}</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={graficoDrill(g.posicion, i)} alt={`${d.nombre} (${g.posicion}): ${d.desc}`} loading="lazy" width={1080} height={1696}
                    className="mt-2 ml-3 h-auto w-full max-w-xs rounded-lg border border-borde" />
                </details>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <details className="tarjeta group p-5 transition-colors hover:border-marca" style={{ borderTop: "3px solid var(--color-marca)" }}>
      <Resumen titulo="Position Drills" icono="pruebas" chip="Técnica" color="var(--color-marca)"
        detalle="8ª prueba · de 1 a 5 estrellas propias · la califica un coach de posición" />
      <dl className="mt-4 mb-4 flex flex-col gap-2 border-t border-borde pt-4 text-sm">
        <div><dt className="font-semibold text-marca">Qué mide</dt><dd>La técnica propia de la posición: juego de pies, manos, explosividad, control corporal y lectura de la jugada.</dd></div>
        <div><dt className="font-semibold text-marca">Cómo se ejecuta</dt><dd>Cada atleta realiza los drills de su posición mientras un coach de posición observa y califica. Toca un drill para ver su gráfico y cómo se ejecuta. DL aplica a DT y DE; FB se evalúa con RB.</dd></div>
        <div><dt className="font-semibold text-marca">Calificación</dt><dd>De 1 a 5 estrellas propias, según el desempeño en los drills de su posición, evaluadas por un coach de posición. Suman el 10 % de la puntuación del Combine; las pruebas físicas, el 90 %.</dd><dd className="mt-1 flex items-center gap-2"><EstrellasDrills valor={null} /><span className="text-xs text-suave">Estrellas de Position Drills (en verde aqua)</span></dd></div>
      </dl>
      <div className="flex flex-col gap-5">
        {lado("Defensive Drills", DRILLS_DEFENSIVOS)}
        {lado("Offensive Drills", DRILLS_OFENSIVOS)}
      </div>
    </details>
  );
}

/** Encabezado desplegable de cada prueba (Checo 2026-12-10: tarjetas plegadas y simétricas). */
function Resumen({ titulo, icono, chip, color, detalle }: { titulo: string; icono: NombreIcono; chip: string; color: string; detalle: string }) {
  return (
    <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="titulo flex items-center gap-3 text-lg italic" style={{ fontWeight: 800 }}><PlacaIcono nombre={icono} tam={36} />{titulo}</h2>
        <span className="flex shrink-0 items-center gap-2">
          <span className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ color, background: `color-mix(in srgb, ${color} 15%, transparent)` }}>{chip}</span>
          <ChevronDown size={18} className="text-suave transition-transform group-open:rotate-180" aria-hidden />
        </span>
      </div>
      <p className="text-xs text-suave">{detalle}</p>
    </summary>
  );
}
