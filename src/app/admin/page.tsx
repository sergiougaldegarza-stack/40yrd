import Link from "next/link";
import { requiereRol } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Encabezado } from "@/components/ui";
import { aprobarEquipo } from "./acciones";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  await requiereRol("admin_general", "admin_combine");
  const sb = supabaseAdmin();
  const cuenta = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const [atletas, completos, sinCombine, borrador, enviadas, publicadas] = await Promise.all([
    cuenta(sb.from("atletas").select("id", { count: "exact", head: true }).eq("activo", true)),
    cuenta(sb.from("v_atletas_publicos").select("id", { count: "exact", head: true })),
    cuenta(sb.from("atletas").select("id, evaluaciones!left(id)", { count: "exact", head: true }).eq("activo", true).is("evaluaciones", null)),
    cuenta(sb.from("evaluaciones").select("id", { count: "exact", head: true }).eq("estado", "borrador")),
    cuenta(sb.from("evaluaciones").select("id", { count: "exact", head: true }).eq("estado", "enviada")),
    cuenta(sb.from("evaluaciones").select("id", { count: "exact", head: true }).eq("estado", "publicada")),
  ]);
  const { data: equipos } = await sb.from("equipos").select("id, nombre, ligas(nombre)").eq("aprobado", false);
  const { data: porCategoria } = await sb.from("atletas").select("categorias(nombre)").eq("activo", true);
  const dist = new Map<string, number>();
  (porCategoria ?? []).forEach((a) => { const n = (a.categorias as unknown as { nombre: string } | null)?.nombre ?? "Sin categoría"; dist.set(n, (dist.get(n) ?? 0) + 1); });
  const maxDist = Math.max(1, ...dist.values());
  const kpi = [
    ["Atletas activos", atletas, "/admin/atletas"], ["Perfiles completos (públicos)", completos, "/admin/atletas?filtro=completos"],
    ["Pre-registros sin Combine", sinCombine, "/admin/atletas?filtro=sin_combine"], ["Evaluaciones en Borrador", borrador, "/admin/combines"],
    ["Enviadas a publicación", enviadas, "/admin/combines"], ["Evaluaciones publicadas", publicadas, "/"],
  ] as const;
  return (
    <>
      <Encabezado titulo="Dashboard" subtitulo="Resumen de la plataforma" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {kpi.map(([t, v, href]) => (
          <Link key={t} href={href} className="tarjeta p-4 hover:border-marca"><p className="text-sm text-suave">{t}</p><p className="num titulo mt-1 text-3xl text-marca">{v}</p></Link>
        ))}
      </div>
      <section className="tarjeta mt-6 p-4">
        <h2 className="titulo mb-3 text-sm">Atletas por categoría</h2>
        {[...dist].sort((a, b) => b[1] - a[1]).map(([n, v]) => (
          <div key={n} className="mb-2 flex items-center gap-3 text-sm"><span className="w-36 truncate">{n}</span><span className="h-3 rounded bg-marca" style={{ width: `${(v / maxDist) * 60}%` }} /><span className="num text-suave">{v}</span></div>
        ))}
      </section>
      {(equipos ?? []).length > 0 && (
        <section className="tarjeta mt-6 p-4">
          <h2 className="titulo mb-3 text-sm">Equipos propuestos por atletas</h2>
          {(equipos ?? []).map((e) => (
            <form key={e.id} action={aprobarEquipo} className="flex items-center justify-between border-t border-borde py-2 first:border-0">
              <span>{e.nombre} <span className="text-suave">· {(e.ligas as unknown as { nombre: string })?.nombre}</span></span>
              <input type="hidden" name="equipo_id" value={e.id} /><button className="btn btn-sec">Aprobar</button>
            </form>
          ))}
        </section>
      )}
    </>
  );
}
