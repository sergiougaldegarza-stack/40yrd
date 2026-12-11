import Link from "next/link";
import { GoldStandard } from "@/components/Insignias";
import { Eye, Trophy } from "lucide-react";
import { supabasePublico } from "@/lib/supabase/server";
import { usuarioActual, esAdmin } from "@/lib/auth";
import { type FilaRanking } from "@/lib/datos";
import { fecha } from "@/lib/formato";
import { Avatar, Encabezado, Vacio } from "@/components/ui";
import { Filtros } from "./Filtros";

export const metadata = { title: "Atletas" };
const pos = (p: string) => p.replace("OL_", "OL ");

/** Atletas con tiempos publicados de algún Combine, de mayor a menor puntuación, con filtros (Checo 2026-12-09). */
export default async function Atletas({ searchParams }: PageProps<"/atletas">) {
  const sp = await searchParams;
  const v = {
    nombre: String(sp.nombre ?? "").trim(),
    liga: String(Number(sp.liga) || ""),
    equipo: String(Number(sp.equipo) || ""),
    categoria: String(Number(sp.categoria) || ""),
    posicion: String(sp.posicion ?? ""),
    orden: sp.orden === "nombre" ? "nombre" : "",
  };
  const sb = supabasePublico();
  let q = sb.from("v_ranking").select("*").limit(500);
  q = v.orden === "nombre" ? q.order("nombre_completo") : q.order("lugar");
  if (v.nombre) q = q.ilike("nombre_completo", `%${v.nombre.replace(/[%_,()]/g, "")}%`);
  if (v.liga) q = q.eq("liga_id", Number(v.liga));
  if (v.equipo) q = q.eq("equipo_id", Number(v.equipo));
  if (v.categoria) q = q.eq("categoria_id", Number(v.categoria));
  if (v.posicion) q = q.eq("posicion", v.posicion);
  const [{ data }, { data: ligas }, { data: categorias }, { data: equipos }, { data: posiciones }, u] = await Promise.all([
    q,
    sb.from("ligas").select("id, nombre").order("nombre"),
    sb.from("categorias").select("id, liga_id, nombre").order("orden"),
    sb.from("equipos").select("id, liga_id, nombre").eq("aprobado", true).order("nombre"),
    sb.from("posiciones").select("codigo, nombre").order("orden"),
    usuarioActual(),
  ]);
  const filas = (data ?? []) as FilaRanking[];
  const hayFiltro = v.nombre || v.liga || v.equipo || v.categoria || v.posicion;

  return (
    <>
      <Encabezado icono="atletas" etiqueta="Base de talento" titulo="Atletas" subtitulo={`${filas.length} ${filas.length === 1 ? "atleta" : "atletas"} con resultados de Combine`}>
        {esAdmin(u) && <Link href="/admin/atletas" className="btn btn-sec">Pre-registros (admin)</Link>}
      </Encabezado>

      <Filtros v={v} total={filas.length} ligas={ligas ?? []} categorias={categorias ?? []} equipos={equipos ?? []} posiciones={posiciones ?? []} />

      {filas.length === 0 ? (
        <Vacio icono="atletas" titulo={hayFiltro ? "Ningún atleta coincide con los filtros" : "Aún no hay atletas con resultados publicados"} texto={hayFiltro ? "Prueba con otros filtros." : "Aparecerán después del primer Combine."} />
      ) : (
        <>
          {/* Computadora: tabla */}
          <div className="tarjeta hidden overflow-hidden md:block">
            <table className="tabla-rk">
              <thead><tr><th>Atleta</th><th>Liga</th><th>Categoría</th><th>Equipo</th><th>Pos.</th><th>Último Combine</th><th>Puntuación</th><th className="text-right">Ver</th></tr></thead>
              <tbody>
                {filas.map((a) => (
                  <tr key={a.atleta_id} className="group">
                    <td>
                      <Link href={`/atletas/${a.atleta_id}`} className="flex items-center gap-3">
                        <Avatar nombre={a.nombre_completo} foto={a.foto_path} pais={a.pais} tam={42} />
                        <span className="min-w-0"><span className="flex items-center gap-1.5 font-bold leading-tight group-hover:text-marca">{a.nombre_completo}{a.gold_standard && <GoldStandard tam={20} />}</span><span className="block text-xs text-suave">Nac. {a.anio_nacimiento}</span></span>
                      </Link>
                    </td>
                    <td className="text-sm">{a.liga ?? "—"}</td>
                    <td className="text-sm">{a.categoria ?? "—"}</td>
                    <td className="text-sm uppercase">{a.equipo ?? "—"}</td>
                    <td><span className="chip">{pos(a.posicion)}</span></td>
                    <td className="text-sm text-suave">{fecha(a.fecha)}</td>
                    <td><span className="num puntos inline-flex items-center gap-1.5 text-lg text-marca"><Trophy size={16} aria-hidden />{Number(a.puntuacion).toFixed(1)}</span></td>
                    <td className="text-right"><Link href={`/atletas/${a.atleta_id}`} aria-label={`Ver perfil de ${a.nombre_completo}`} className="inline-flex rounded-lg p-2 text-suave hover:bg-marca/10 hover:text-marca"><Eye size={18} /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Celular: tarjetas */}
          <ol className="flex flex-col gap-2 md:hidden">
            {filas.map((a) => (
              <li key={a.atleta_id}>
                <Link href={`/atletas/${a.atleta_id}`} className="tarjeta flex items-center gap-3 p-3 hover:border-marca">
                  <Avatar nombre={a.nombre_completo} foto={a.foto_path} pais={a.pais} />
                  <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 font-bold"><span className="truncate">{a.nombre_completo}</span>{a.gold_standard && <GoldStandard tam={20} />}</span>
                    <span className="block truncate text-xs text-suave"><span className="chip mr-1">{pos(a.posicion)}</span>{[a.equipo, a.categoria, a.liga].filter(Boolean).join(" · ")}</span></span>
                  <span className="num puntos inline-flex items-center gap-1 text-lg text-marca"><Trophy size={14} aria-hidden />{Number(a.puntuacion).toFixed(1)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
