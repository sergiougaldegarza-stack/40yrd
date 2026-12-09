import { PlacaIcono, type NombreIcono } from "@/components/Icono";
import { supabasePublico } from "@/lib/supabase/server";
import { Encabezado } from "@/components/ui";

export const metadata = { title: "Pruebas" };
const colorArea: Record<string, string> = { Velocidad: "var(--color-velocidad)", Agilidad: "var(--color-agilidad)", Fuerza: "var(--color-fuerza)", Potencia: "var(--color-potencia)" };
const iconoArea: Record<string, NombreIcono> = { Velocidad: "velocidad", Agilidad: "agilidad", Fuerza: "fuerza", Potencia: "potencia" };
const unidad: Record<string, string> = { s: "segundos", in: "pulgadas", reps: "repeticiones y libras" };

export default async function Pruebas() {
  const { data } = await supabasePublico().from("pruebas").select("*").eq("activa", true).order("orden");
  return (
    <>
      <Encabezado icono="pruebas" etiqueta="Combine 40 YRD" titulo="Pruebas" subtitulo="Las 7 pruebas oficiales del Combine 40 YRD. Cada una tiene 2 intentos y cuenta el mejor intento válido." />
      <div className="grid gap-4 md:grid-cols-2">
        {(data ?? []).map((p) => (
          <article key={p.codigo} className="tarjeta p-5 transition-colors hover:border-marca">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="titulo flex items-center gap-3 text-lg italic" style={{ fontWeight: 800 }}><PlacaIcono nombre={iconoArea[p.area] ?? "pruebas"} tam={36} />{p.nombre}</h2>
              <span className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ color: colorArea[p.area], background: `color-mix(in srgb, ${colorArea[p.area]} 15%, transparent)` }}>{p.area}</span>
            </div>
            <p className="mb-3 text-xs text-suave">{unidad[p.unidad]} · {p.intentos} intentos · {p.menor_es_mejor ? "gana el menor tiempo" : "gana la mayor marca"}</p>
            <dl className="flex flex-col gap-2 text-sm">
              <div><dt className="font-semibold text-marca">Qué mide</dt><dd>{p.que_mide}</dd></div>
              <div><dt className="font-semibold text-marca">Cómo se ejecuta</dt><dd>{p.como_se_ejecuta}</dd></div>
              <div><dt className="font-semibold text-marca">Técnica recomendada</dt><dd>{p.tecnica}</dd></div>
            </dl>
          </article>
        ))}
      </div>
    </>
  );
}
