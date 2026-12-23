import Link from "next/link";
import { GoldStandard } from "@/components/Insignias";
import { ChevronRight } from "lucide-react";
import { ranking } from "@/lib/datos";
import { Avatar, Encabezado, Estrellas, Vacio } from "@/components/ui";

const pos = (p: string) => p.replace("OL_", "OL ");

// Portada: sí sale en buscadores, pero los nombres de atletas no aparecen en el texto del resultado (data-nosnippet).
export const metadata = {
  title: { absolute: "40 YRD · Combine de Football Americano en México" },
  description: "Combine de football americano en México: 8 pruebas, resultados oficiales y ranking nacional. Haz tu Pre-registro.",
  openGraph: { title: "40 YRD · Combine de Football Americano en México", description: "8 pruebas, resultados oficiales y ranking nacional. Haz tu Pre-registro.", url: "/", siteName: "40 YRD", locale: "es_MX", type: "website" },
  robots: { index: true, follow: true, noimageindex: true }, // las fotos del TOP 25 no van a Google Imágenes
};

export default async function Top25() {
  const filas = await ranking(25);
  return (
    <>
      <Encabezado
        icono="top25"
        etiqueta={`Ranking nacional · ${new Date().getFullYear()}`}
        titulo="TOP 25"
        subtitulo="Los mejores atletas de football americano en México, por la puntuación de su mejor Combine."
      />
      {filas.length === 0 ? (
        <Vacio icono="top25" titulo="Aún no hay atletas con evaluaciones publicadas" texto="El ranking aparecerá después del primer Combine.">
          <Link href="/registro" className="btn btn-marca">Hacer mi Pre-registro</Link>
        </Vacio>
      ) : (
        <section className="relative overflow-hidden rounded-2xl border p-3 md:p-5" style={{ borderColor: "rgb(0 199 149 / .3)", background: "linear-gradient(120deg, #0f172a 40%, #06352f 100%)" }}>
          {/* Estilo "transmisión deportiva" (dirección A, Checo 2026-12-11), solo en el TOP 25. */}
          <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "repeating-linear-gradient(115deg, transparent 0 22px, rgb(0 199 149 / .06) 22px 30px)" }} />
          <div className="relative mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xl font-black italic uppercase md:text-2xl">
              <span className="inline-block -skew-x-12 px-3 text-fondo" style={{ background: "linear-gradient(90deg, #00c795, #0ea5a0)" }}><span className="inline-block skew-x-12">Top 25</span></span>
              Nacional
            </h2>
            <Link href="/atletas" className="flex items-center gap-1 text-sm font-semibold text-marca hover:underline">
              Ver todos <ChevronRight size={16} aria-hidden />
            </Link>
          </div>
          <ol data-nosnippet className="relative flex flex-col gap-1.5">
            {filas.map((f) => {
              const uno = f.lugar === 1;
              return (
                <li key={f.atleta_id}>
                  <Link
                    href={`/atletas/${f.atleta_id}`}
                    className="group flex items-center gap-2 rounded-r-xl border-l-[3px] py-2 pr-3 transition hover:brightness-125 md:gap-4 md:pr-4"
                    style={{ borderLeftColor: uno ? "#f5c542" : "#1f2a44", background: uno ? "linear-gradient(90deg, #2a2410, #0f172a)" : "linear-gradient(90deg, #16233d, #0f172a)" }}
                  >
                    <span className="w-6 shrink-0 text-center text-lg font-black italic md:w-12 md:text-2xl" style={{ color: uno ? "#f5c542" : "#00c795" }}>{f.lugar}</span>
                    <span className="shrink-0 rounded-full" style={{ boxShadow: "0 0 0 2px #00c795" }}>
                      <Avatar nombre={f.nombre_completo} foto={f.foto_path} pais={f.pais} tam={40} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-sm font-black italic uppercase leading-tight group-hover:text-marca md:text-lg"><span className="md:truncate">{f.nombre_completo}</span>{f.gold_standard && <GoldStandard tam={22} />}</span>
                      <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] font-bold uppercase text-texto/80 md:text-xs">
                        <span className="inline-block shrink-0 -skew-x-12 bg-marca px-1.5 font-black text-fondo"><span className="inline-block skew-x-12">{pos(f.posicion)}</span></span>
                        <span className="truncate">{[f.equipo, f.categoria, f.liga].filter(Boolean).join(" · ")}</span>
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="num block text-xl font-black italic leading-none text-marca md:text-3xl">{Number(f.puntuacion).toFixed(1)}</span>
                      <Estrellas n={f.estrellas} tam="text-[10px] md:text-xs" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </>
  );
}
