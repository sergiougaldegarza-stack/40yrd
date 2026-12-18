import { requiereRol } from "@/lib/auth";
import { Encabezado, Vacio } from "@/components/ui";
import { Icono } from "@/components/Icono";
import { fecha } from "@/lib/formato";
import { combinesConResultados } from "@/lib/coachData";
import { aceptoReglasCoach } from "@/lib/reglasCoach";
import { ReglasCoach } from "./ReglasCoach";

export const metadata = { title: "Coach Data" };

/** Coach Data (Checo 2026-12-14): inicio del coach aprobado; también lo ve el Admin General. */
export default async function CoachData() {
  const u = await requiereRol("coach", "admin_general");
  const [combines, acepto] = await Promise.all([combinesConResultados(), aceptoReglasCoach(u)]);
  return (
    <>
      <Encabezado icono="coachData" etiqueta={u.rol === "coach" ? `Coach · ${u.nombre}` : "Admin General"} titulo="Coach Data"
        subtitulo="Descarga en Excel los resultados de cada Combine: medidas, mejores marcas, puntuación, estrellas, Position Drills y highlights." />
      {!acepto && <ReglasCoach />}
      {typeof acepto === "string" && <p className="mb-3 text-xs text-excelente">✓ Aceptaste las Reglas para Coaches el {fecha(acepto)} · <a href="/privacidad#parte-v" className="text-marca underline">Ver Reglas</a></p>}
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
              {acepto ? (
                <a href={`/coach-data/${c.id}/excel`} className="btn btn-marca min-h-10" download>
                  <Icono nombre="coachData" tam={18} /> Descargar Excel
                </a>
              ) : (
                <span className="text-right">
                  <span className="btn min-h-10 cursor-not-allowed border border-borde text-suave"><Icono nombre="coachData" tam={18} /> Descargar Excel</span>
                  <span className="block text-xs text-normal">🔒 Acepta las Reglas para descargar</span>
                </span>
              )}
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
