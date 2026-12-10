import { PlacaIcono, type NombreIcono } from "@/components/Icono";
import { supabasePublico } from "@/lib/supabase/server";
import { Encabezado } from "@/components/ui";
import { DRILLS_DEFENSIVOS, DRILLS_OFENSIVOS, type GrupoDrills } from "@/lib/drills";

export const metadata = { title: "Pruebas" };
const colorArea: Record<string, string> = { Velocidad: "var(--color-velocidad)", Agilidad: "var(--color-agilidad)", Fuerza: "var(--color-fuerza)", Potencia: "var(--color-potencia)" };
const iconoArea: Record<string, NombreIcono> = { Velocidad: "velocidad", Agilidad: "agilidad", Fuerza: "fuerza", Potencia: "potencia" };
const unidad: Record<string, string> = { s: "segundos", in: "pulgadas", reps: "repeticiones y libras" };

export default async function Pruebas() {
  const { data } = await supabasePublico().from("pruebas").select("*").eq("activa", true).order("orden");
  return (
    <>
      <Encabezado icono="pruebas" etiqueta="Combine 40 YRD" titulo="Pruebas" subtitulo="Las 7 pruebas medibles del Combine 40 YRD (2 intentos, cuenta el mejor intento válido) y Position Drills, la 8ª, que evalúa un coach." />
      <div className="grid gap-4 md:grid-cols-2">
        {(data ?? []).map((p) => (
          <article key={p.codigo} className="tarjeta p-5 transition-colors hover:border-[var(--area)]" style={{ borderTop: `3px solid ${colorArea[p.area]}`, ["--area" as string]: colorArea[p.area] }}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="titulo flex items-center gap-3 text-lg italic" style={{ fontWeight: 800 }}><PlacaIcono nombre={iconoArea[p.area] ?? "pruebas"} tam={36} />{p.nombre}</h2>
              <span className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ color: colorArea[p.area], background: `color-mix(in srgb, ${colorArea[p.area]} 15%, transparent)` }}>{p.area}</span>
            </div>
            <p className="mb-3 text-xs text-suave">{unidad[p.unidad]} · {p.intentos} intentos · {p.menor_es_mejor ? "gana el menor tiempo" : "gana la mayor marca"}</p>
            <dl className="flex flex-col gap-2 text-sm">
              <div><dt className="font-semibold" style={{ color: colorArea[p.area] }}>Qué mide</dt><dd>{p.que_mide}</dd></div>
              <div><dt className="font-semibold" style={{ color: colorArea[p.area] }}>Cómo se ejecuta</dt><dd>{p.como_se_ejecuta}</dd></div>
              <div><dt className="font-semibold" style={{ color: colorArea[p.area] }}>Técnica recomendada</dt><dd>{p.tecnica}</dd></div>
            </dl>
          </article>
        ))}
        <PositionDrills />
      </div>
    </>
  );
}

/** 8ª prueba: Position Drills (Checo 2026-12-10). Ficha informativa; aún no puntúa. */
function PositionDrills() {
  const lado = (titulo: string, grupos: GrupoDrills[]) => (
    <div>
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-suave">{titulo}</h3>
      <ul className="flex flex-col gap-3">
        {grupos.map((g) => (
          <li key={g.posicion} className="flex gap-3">
            <span className="titulo h-fit w-14 shrink-0 rounded-md bg-marca/15 px-2 py-0.5 text-center text-xs text-marca">{g.posicion}</span>
            <div className="flex min-w-0 flex-col gap-1">
              {g.drills.map((d) => (
                <details key={d.nombre} className="group text-sm">
                  <summary className="cursor-pointer list-none font-semibold marker:hidden hover:text-marca">
                    <span className="mr-1 inline-block text-marca transition-transform group-open:rotate-90">›</span>{d.nombre}
                  </summary>
                  <p className="mt-1 pl-3 text-xs text-suave">{d.desc}</p>
                </details>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <article className="tarjeta p-5 transition-colors hover:border-marca md:col-span-2" style={{ borderTop: "3px solid var(--color-marca)" }}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="titulo flex items-center gap-3 text-lg italic" style={{ fontWeight: 800 }}><PlacaIcono nombre="pruebas" tam={36} />Position Drills</h2>
        <span className="rounded-full bg-marca/15 px-2 py-0.5 text-xs font-semibold text-marca">Técnica</span>
      </div>
      <p className="mb-3 text-xs text-suave">8ª prueba · escala de 1 a 5 · la evalúa un coach de posición · por ahora no cuenta en la puntuación ni en los rankings</p>
      <dl className="mb-4 flex flex-col gap-2 text-sm">
        <div><dt className="font-semibold text-marca">Qué mide</dt><dd>La técnica propia de la posición: juego de pies, manos, explosividad, control corporal y lectura de la jugada.</dd></div>
        <div><dt className="font-semibold text-marca">Cómo se ejecuta</dt><dd>Cada atleta realiza los drills de su posición mientras un coach de posición observa y califica. Toca un drill para ver cómo se ejecuta. DL aplica a DT y DE; FB se evalúa con RB.</dd></div>
        <div><dt className="font-semibold text-marca">Calificación</dt><dd>Escala de 1 a 5, evaluada por un coach de posición. Se mostrará como nota aparte del puntaje del Combine.</dd></div>
      </dl>
      <div className="grid gap-5 md:grid-cols-2">
        {lado("Defensive Drills", DRILLS_DEFENSIVOS)}
        {lado("Offensive Drills", DRILLS_OFENSIVOS)}
      </div>
    </article>
  );
}
