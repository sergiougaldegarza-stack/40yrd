import { supabasePublico } from "@/lib/supabase/server";
import { Encabezado } from "@/components/ui";
import { resultado } from "@/lib/formato";

export const metadata = { title: "Récords Históricos" };
const GRUPOS = ["QB", "RB", "WR", "TE", "OL", "DE", "DT", "LB", "CB", "S"];
// Color de la posición por lado del balón, para dar variedad (Checo 2026-12-09): ofensiva dorado, defensiva azul.
const OFENSIVA = ["QB", "RB", "WR", "TE", "OL"];
const colorGrupo = (g: string) => (OFENSIVA.includes(g) ? "#f5c542" : "#60a5fa");
const NOMBRE_GRUPO: Record<string, string> = { OL: "OL (Tackle, Guard, Center)", CB: "CB y DB" };

export default async function Records() {
  const { data } = await supabasePublico().from("v_records_historicos").select("*").order("orden");
  const filas = data ?? [];
  return (
    <>
      <Encabezado icono="records" etiqueta="Combine NFL · desde 2000" titulo="Récords Históricos" subtitulo="Mejores marcas oficiales del Combine NFL desde el año 2000, por posición. Son solo referencia: la puntuación usa el promedio NFL de cada posición." />
      <div className="grid gap-4 md:grid-cols-2">
        {GRUPOS.map((g) => (
          <section key={g} className="tarjeta p-4">
            <h2 className="titulo mb-3 flex items-center gap-2 border-b-2 pb-2 italic" style={{ fontWeight: 800, borderColor: colorGrupo(g) }}><span className="-skew-x-12 rounded px-2 text-fondo" style={{ background: colorGrupo(g) }}><span className="inline-block skew-x-12">{g}</span></span><span className="text-sm text-suave">{NOMBRE_GRUPO[g] ? NOMBRE_GRUPO[g].replace(/^\S+\s/, "") : "Posición"}</span><span className="ml-auto text-[10px] not-italic tracking-widest" style={{ color: colorGrupo(g) }}>{OFENSIVA.includes(g) ? "OFENSIVA" : "DEFENSIVA"}</span></h2>
            <table className="w-full text-sm">
              <tbody>
                {filas.filter((f) => f.grupo_posicion === g).map((f) => (
                  <tr key={f.prueba_codigo} className="border-t border-borde first:border-0">
                    <td className="py-2 pr-2">{f.prueba}</td>
                    <td className="num py-2 pr-2 text-right font-semibold">
                      {f.prueba_codigo === "BENCH_PRESS" ? `${f.record_valor} reps` : resultado(f.prueba_codigo, Number(f.record_valor))}
                    </td>
                    <td className="py-2 text-right text-suave">{f.record_atleta} <span className="num">({f.record_anio})</span></td>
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
