import Link from "next/link";
import { ranking } from "@/lib/datos";
import { Avatar, Encabezado, Estrellas, Medalla, Vacio } from "@/components/ui";

const pos = (p: string) => p.replace("OL_", "OL ");

export default async function Top25() {
  const filas = await ranking(25);
  return (
    <>
      <Encabezado
        icono="top25"
        etiqueta={`Ranking nacional · ${new Date().getFullYear()}`}
        titulo="TOP 25"
        subtitulo="Los mejores atletas de football americano en México, por puntuación de su Combine más reciente."
      />
      {filas.length === 0 ? (
        <Vacio icono="top25" titulo="Aún no hay atletas con evaluaciones publicadas" texto="El ranking aparecerá después del primer Combine.">
          <Link href="/registro" className="btn btn-marca">Hacer mi Pre-registro</Link>
        </Vacio>
      ) : (
        <>
          {/* Computadora: tabla tipo ranking de reclutamiento */}
          <div className="tarjeta hidden overflow-hidden md:block">
            <table className="tabla-rk">
              <thead>
                <tr>
                  <th className="w-16 text-center">Rk</th><th>Atleta</th><th>Pos</th><th>Categoría</th><th>Liga</th><th>Nac.</th><th>Estrellas</th><th className="text-right">Puntos</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.atleta_id} className="group">
                    <td className="text-center"><Medalla lugar={f.lugar} /></td>
                    <td>
                      <Link href={`/atletas/${f.atleta_id}`} className="flex items-center gap-3">
                        <Avatar nombre={f.nombre_completo} foto={f.foto_path} pais={f.pais} tam={46} />
                        <span className="min-w-0">
                          <span className="block truncate font-bold group-hover:text-marca">{f.nombre_completo}</span>
                          <span className="block truncate text-xs uppercase tracking-wide text-suave">{f.equipo ?? "Sin equipo"}</span>
                        </span>
                      </Link>
                    </td>
                    <td><span className="chip">{pos(f.posicion)}</span></td>
                    <td className="text-sm">{f.categoria ?? "—"}</td>
                    <td className="text-sm font-semibold">{f.liga ?? "—"}</td>
                    <td className="num text-sm text-suave">{f.anio_nacimiento}</td>
                    <td><Estrellas n={f.estrellas} tam="text-sm" />{f.num_nr > 0 && <span className="block text-[11px] text-nr">{f.num_nr} NR</span>}</td>
                    <td className="text-right"><span className="num puntos text-2xl text-marca">{Number(f.puntuacion).toFixed(1)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Celular: renglones compactos */}
          <ol className="flex flex-col gap-2 md:hidden">
            {filas.map((f) => (
              <li key={f.atleta_id}>
                <Link href={`/atletas/${f.atleta_id}`} className="tarjeta flex items-center gap-3 p-3 hover:border-marca">
                  <Medalla lugar={f.lugar} />
                  <Avatar nombre={f.nombre_completo} foto={f.foto_path} pais={f.pais} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{f.nombre_completo}</span>
                    <span className="block truncate text-xs text-suave">
                      <span className="chip mr-1">{pos(f.posicion)}</span>
                      {[f.equipo, f.categoria, f.liga].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="num puntos block text-xl text-marca">{Number(f.puntuacion).toFixed(1)}</span>
                    <Estrellas n={f.estrellas} tam="text-xs" />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
