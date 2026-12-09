import Link from "next/link";
import { ranking } from "@/lib/datos";
import { Avatar, Encabezado, Estrellas, Medalla, Vacio } from "@/components/ui";

export default async function Top25() {
  const filas = await ranking(25);
  return (
    <>
      <Encabezado titulo="TOP 25" subtitulo="Ranking general por puntuación acumulada del Combine más reciente de cada atleta." />
      {filas.length === 0 ? (
        <Vacio icono="🏆" titulo="Aún no hay atletas con evaluaciones publicadas" texto="El ranking aparecerá después del primer Combine.">
          <Link href="/registro" className="btn btn-marca">Hacer mi Pre-registro</Link>
        </Vacio>
      ) : (
        <ol className="flex flex-col gap-2">
          {filas.map((f) => (
            <li key={f.atleta_id}>
              <Link href={`/atletas/${f.atleta_id}`} className="tarjeta flex items-center gap-3 p-3 hover:border-marca md:gap-4 md:p-4">
                <span className="flex w-9 justify-center"><Medalla lugar={f.lugar} /></span>
                <Avatar nombre={f.nombre_completo} foto={f.foto_path} pais={f.pais} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{f.nombre_completo}</span>
                  <span className="block truncate text-sm text-suave">
                    <span className="chip mr-1">{f.posicion.replace("OL_", "OL ")}</span>
                    {[f.equipo, `Nac. ${f.anio_nacimiento}`, f.categoria, f.liga].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="text-right">
                  <span className="num titulo block text-2xl text-marca">{Number(f.puntuacion).toFixed(1)}</span>
                  <Estrellas n={f.estrellas} tam="text-sm" />
                  {f.num_nr > 0 && <span className="block text-xs text-nr">{f.num_nr} NR</span>}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
