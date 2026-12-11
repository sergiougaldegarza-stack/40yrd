import Link from "next/link";
import { GoldStandard } from "@/components/Insignias";
import { ChevronRight } from "lucide-react";
import { ranking } from "@/lib/datos";
import { Avatar, Encabezado, Estrellas, Medalla, Vacio } from "@/components/ui";
import { Icono } from "@/components/Icono";

const pos = (p: string) => p.replace("OL_", "OL ");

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
        <section className="tarjeta p-4 md:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="titulo flex items-center gap-2 text-lg font-extrabold uppercase tracking-wide">
              <Icono nombre="top25" tam={20} className="text-oro" /> Top 25 atletas
            </h2>
            <Link href="/atletas" className="flex items-center gap-1 text-sm font-semibold text-marca hover:underline">
              Ver todos <ChevronRight size={16} aria-hidden />
            </Link>
          </div>
          <ol className="flex flex-col gap-2">
            {filas.map((f) => (
              <li key={f.atleta_id}>
                <Link href={`/atletas/${f.atleta_id}`} className="group flex items-center gap-3 rounded-xl border border-transparent bg-fondo/60 p-3 transition hover:border-marca md:gap-4 md:px-4">
                  <Medalla lugar={f.lugar} />
                  <Avatar nombre={f.nombre_completo} foto={f.foto_path} pais={f.pais} tam={48} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-bold group-hover:text-marca md:text-lg"><span className="truncate">{f.nombre_completo}</span>{f.gold_standard && <GoldStandard tam={22} />}</span>
                    <span className="block truncate text-xs text-suave md:text-sm">
                      {[pos(f.posicion), f.equipo, `Nac. ${f.anio_nacimiento}`, f.categoria, f.liga].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="hidden md:block"><Estrellas n={f.estrellas} tam="text-lg" /></span>
                  <span className="text-right">
                    <span className="num puntos block text-2xl text-marca md:text-3xl">{Number(f.puntuacion).toFixed(1)}</span>
                    <span className="md:hidden"><Estrellas n={f.estrellas} tam="text-xs" /></span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
