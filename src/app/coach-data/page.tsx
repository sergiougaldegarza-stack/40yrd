import { requiereRol } from "@/lib/auth";
import { Encabezado, Vacio } from "@/components/ui";
import { Icono } from "@/components/Icono";
import { fecha } from "@/lib/formato";
import { combinesConResultados } from "@/lib/coachData";

export const metadata = { title: "Coach Data" };

/** Coach Data (Checo 2026-12-14): inicio del coach aprobado; también lo ve el Admin General. */
export default async function CoachData() {
  const u = await requiereRol("coach", "admin_general");
  const combines = await combinesConResultados();
  return (
    <>
      <Encabezado icono="coachData" etiqueta={u.rol === "coach" ? `Coach · ${u.nombre}` : "Admin General"} titulo="Coach Data"
        subtitulo="Descarga en Excel los resultados de cada Combine: medidas, mejores marcas, puntuación, estrellas, Position Drills y highlights." />
      {combines.length === 0 ? (
        <Vacio icono="coachData" titulo="Aún no hay Combines con resultados" texto="Aquí aparecerán en cuanto se publiquen." />
      ) : (
        <div className="flex flex-col gap-2">
          {combines.map((c) => (
            <div key={c.id} className="tarjeta flex flex-wrap items-center justify-between gap-3 p-4">
              <span>
                <span className="font-semibold">{c.nombre}</span>
                <span className="block text-sm text-suave">{c.ciudad}{c.sede ? ` · ${c.sede}` : ""} · {fecha(c.fecha)} · <span className="num">{c.atletas}</span> atletas</span>
              </span>
              <a href={`/coach-data/${c.id}/excel`} className="btn btn-marca min-h-10" download>
                <Icono nombre="coachData" tam={18} /> Descargar Excel
              </a>
            </div>
          ))}
        </div>
      )}
      <p className="mt-6 text-xs text-suave">
        Solo incluye atletas con consentimiento y resultados publicados, con su año de nacimiento. Cada descarga queda registrada.
        Usa estos datos solo con fines deportivos y de reclutamiento, sin compartirlos con terceros.
      </p>
    </>
  );
}
