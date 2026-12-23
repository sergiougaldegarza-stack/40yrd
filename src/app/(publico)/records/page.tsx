import { supabasePublico } from "@/lib/supabase/server";
import { INDEXAR } from "@/lib/seo";
import { Encabezado } from "@/components/ui";
import { resultado } from "@/lib/formato";

export const metadata = { title: "Récords Históricos", robots: INDEXAR };
const GRUPOS = ["QB", "RB", "WR", "TE", "OL", "DE", "DT", "LB", "CB", "S"];
// Un color por posición para dar variedad (Checo 2026-12-09).
const COLOR_GRUPO: Record<string, string> = {
  QB: "#f5c542", RB: "#fb923c", WR: "#38bdf8", TE: "#a78bfa", OL: "#94a3b8",
  DE: "#f472b6", DT: "#ef4444", LB: "#22c55e", CB: "#2dd4bf", S: "#818cf8",
};
const colorGrupo = (g: string) => COLOR_GRUPO[g] ?? "#00c795";
// DB usa las mismas marcas que CB (decisión de Checo); OL agrupa Tackle, Guard y Center.
const ETIQUETA: Record<string, string> = { CB: "CB / DB" };
const NOTA: Record<string, string> = { OL: "Tackle · Guard · Center" };

export default async function Records() {
  const { data } = await supabasePublico().from("v_records_historicos").select("*").order("orden");
  const filas = data ?? [];
  return (
    <>
      <Encabezado icono="records" etiqueta="Combine NFL · desde 2000" titulo="Récords Históricos" subtitulo="Mejores marcas oficiales del Combine NFL desde el año 2000, por posición. Son solo referencia: la puntuación usa el promedio NFL de cada posición." />
      <div className="grid gap-4 md:grid-cols-2">
        {GRUPOS.map((g) => (
          <section key={g} className="tarjeta p-4">
            <h2 className="titulo mb-3 flex items-center gap-2 border-b-2 pb-2 italic" style={{ fontWeight: 800, borderColor: colorGrupo(g) }}><span className="-skew-x-12 rounded px-2 text-fondo" style={{ background: colorGrupo(g) }}><span className="inline-block skew-x-12">{ETIQUETA[g] ?? g}</span></span>{NOTA[g] && <span className="text-xs not-italic text-suave">{NOTA[g]}</span>}</h2>
            <table className="w-full text-sm">
              <tbody>
                {filas.filter((f) => f.grupo_posicion === g).map((f) => (
                  <tr key={f.prueba_codigo} className="border-t border-borde first:border-0">
                    <td className="py-2 pr-2">
                      <span className="block">{f.prueba}</span>
                      {/* En teléfono el atleta va debajo de la prueba para que nada se encime (Checo 2026-12-10). */}
                      <span className="block text-xs text-suave lg:hidden">{f.record_atleta} <span className="num">({f.record_anio})</span></span>
                    </td>
                    <td className="num whitespace-nowrap py-2 pr-2 text-right align-top font-semibold lg:align-middle">
                      {f.prueba_codigo === "BENCH_PRESS" ? `${f.record_valor} reps` : resultado(f.prueba_codigo, Number(f.record_valor))}
                    </td>
                    <td className="hidden py-2 text-right text-suave lg:table-cell">{f.record_atleta} <span className="num">({f.record_anio})</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
      <p className="mt-4 text-xs text-suave">Se actualiza una vez al año, después del Combine NFL. Bench Press: repeticiones con 225 lb.</p>
    </>
  );
}
