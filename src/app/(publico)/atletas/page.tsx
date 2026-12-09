import Link from "next/link";
import { supabasePublico } from "@/lib/supabase/server";
import { usuarioActual, esAdmin } from "@/lib/auth";
import { type FilaRanking } from "@/lib/datos";
import { Avatar, Encabezado, Estrellas, Medalla, Vacio } from "@/components/ui";
import { Icono } from "@/components/Icono";

export const metadata = { title: "Atletas" };
const pos = (p: string) => p.replace("OL_", "OL ");

/** Todos los atletas con perfil público, de mayor a menor puntuación, con filtros (Checo 2026-12-09). */
export default async function Atletas({ searchParams }: PageProps<"/atletas">) {
  const sp = await searchParams;
  const f = {
    nombre: String(sp.nombre ?? "").trim(),
    liga: Number(sp.liga) || null,
    equipo: Number(sp.equipo) || null,
    categoria: Number(sp.categoria) || null,
    posicion: String(sp.posicion ?? ""),
  };
  const sb = supabasePublico();
  let q = sb.from("v_ranking").select("*").order("lugar").limit(500);
  if (f.nombre) q = q.ilike("nombre_completo", `%${f.nombre.replace(/[%_,()]/g, "")}%`);
  if (f.liga) q = q.eq("liga_id", f.liga);
  if (f.equipo) q = q.eq("equipo_id", f.equipo);
  if (f.categoria) q = q.eq("categoria_id", f.categoria);
  if (f.posicion) q = q.eq("posicion", f.posicion);
  const [{ data }, { data: ligas }, { data: categorias }, { data: equipos }, { data: posiciones }, u] = await Promise.all([
    q,
    sb.from("ligas").select("id, nombre").order("nombre"),
    sb.from("categorias").select("id, liga_id, nombre").order("orden"),
    sb.from("equipos").select("id, liga_id, nombre").eq("aprobado", true).order("nombre"),
    sb.from("posiciones").select("codigo, nombre").order("orden"),
    usuarioActual(),
  ]);
  const filas = (data ?? []) as (FilaRanking & { liga_id: number; equipo_id: number; categoria_id: number })[];
  const deLiga = <T extends { liga_id: number }>(xs: T[] | null) => (xs ?? []).filter((x) => !f.liga || x.liga_id === f.liga);
  const hayFiltro = f.nombre || f.liga || f.equipo || f.categoria || f.posicion;

  return (
    <>
      <Encabezado icono="atletas" etiqueta="Base de talento" titulo="Atletas" subtitulo="Todos los atletas con resultados publicados, de mayor a menor puntuación.">
        {esAdmin(u) && <Link href="/admin/atletas" className="btn btn-sec">Pre-registros (admin)</Link>}
      </Encabezado>

      <form className="tarjeta mb-4 grid gap-3 p-4 md:grid-cols-6" action="/atletas">
        <div className="md:col-span-2">
          <label className="etq" htmlFor="nombre">Nombre</label>
          <input id="nombre" name="nombre" defaultValue={f.nombre} placeholder="Buscar por nombre" className="campo" />
        </div>
        <div><label className="etq" htmlFor="liga">Liga</label>
          <select id="liga" name="liga" defaultValue={f.liga ?? ""} className="campo"><option value="">Todas</option>{(ligas ?? []).map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}</select></div>
        <div><label className="etq" htmlFor="categoria">Categoría</label>
          <select id="categoria" name="categoria" defaultValue={f.categoria ?? ""} className="campo"><option value="">Todas</option>{deLiga(categorias).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></div>
        <div><label className="etq" htmlFor="equipo">Equipo</label>
          <select id="equipo" name="equipo" defaultValue={f.equipo ?? ""} className="campo"><option value="">Todos</option>{deLiga(equipos).map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select></div>
        <div><label className="etq" htmlFor="posicion">Posición</label>
          <select id="posicion" name="posicion" defaultValue={f.posicion} className="campo"><option value="">Todas</option>{(posiciones ?? []).map((p) => <option key={p.codigo} value={p.codigo}>{pos(p.codigo)} · {p.nombre}</option>)}</select></div>
        <div className="flex gap-2 md:col-span-6 md:justify-end">
          {hayFiltro && <Link href="/atletas" className="btn btn-sec">Quitar filtros</Link>}
          <button className="btn btn-marca"><Icono nombre="buscar" tam={16} /> Filtrar</button>
        </div>
      </form>

      {filas.length === 0 ? (
        <Vacio icono="atletas" titulo={hayFiltro ? "Ningún atleta coincide con los filtros" : "Aún no hay atletas con resultados publicados"} texto={hayFiltro ? "Prueba con otros filtros." : "Aparecerán después del primer Combine."} />
      ) : (
        <>
          <p className="mb-2 text-sm text-suave">{filas.length} {filas.length === 1 ? "atleta" : "atletas"}</p>
          <div className="tarjeta hidden overflow-hidden md:block">
            <table className="tabla-rk">
              <thead><tr><th className="w-16 text-center">Rk</th><th>Atleta</th><th>Pos</th><th>Categoría</th><th>Liga</th><th>Nac.</th><th>Estrellas</th><th className="text-right">Puntos</th></tr></thead>
              <tbody>
                {filas.map((a) => (
                  <tr key={a.atleta_id} className="group">
                    <td className="text-center"><Medalla lugar={a.lugar} /></td>
                    <td>
                      <Link href={`/atletas/${a.atleta_id}`} className="flex items-center gap-3">
                        <Avatar nombre={a.nombre_completo} foto={a.foto_path} pais={a.pais} tam={42} />
                        <span className="min-w-0"><span className="block truncate font-bold group-hover:text-marca">{a.nombre_completo}</span><span className="block truncate text-xs uppercase tracking-wide text-suave">{a.equipo ?? "Sin equipo"}</span></span>
                      </Link>
                    </td>
                    <td><span className="chip">{pos(a.posicion)}</span></td>
                    <td className="text-sm">{a.categoria ?? "—"}</td>
                    <td className="text-sm font-semibold">{a.liga ?? "—"}</td>
                    <td className="num text-sm text-suave">{a.anio_nacimiento}</td>
                    <td><Estrellas n={a.estrellas} tam="text-sm" /></td>
                    <td className="text-right"><span className="num puntos text-xl text-marca">{Number(a.puntuacion).toFixed(1)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ol className="flex flex-col gap-2 md:hidden">
            {filas.map((a) => (
              <li key={a.atleta_id}>
                <Link href={`/atletas/${a.atleta_id}`} className="tarjeta flex items-center gap-3 p-3 hover:border-marca">
                  <Medalla lugar={a.lugar} />
                  <Avatar nombre={a.nombre_completo} foto={a.foto_path} pais={a.pais} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-bold">{a.nombre_completo}</span>
                    <span className="block truncate text-xs text-suave"><span className="chip mr-1">{pos(a.posicion)}</span>{[a.equipo, a.categoria, a.liga].filter(Boolean).join(" · ")}</span></span>
                  <span className="text-right"><span className="num puntos block text-xl text-marca">{Number(a.puntuacion).toFixed(1)}</span><Estrellas n={a.estrellas} tam="text-xs" /></span>
                </Link>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
