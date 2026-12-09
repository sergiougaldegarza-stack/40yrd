import Link from "next/link";
import { requiereRol } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Encabezado, Seccion } from "@/components/ui";
import { PlacaIcono } from "@/components/Icono";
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
    ["Atletas activos", atletas, "/admin/atletas", "atletas"], ["Perfiles completos (públicos)", completos, "/admin/atletas?filtro=completos", "seguridad"],
    ["Pre-registros sin Combine", sinCombine, "/admin/atletas?filtro=sin_combine", "registro"], ["Evaluaciones en Borrador", borrador, "/admin/combines", "pruebas"],
    ["Enviadas a publicación", enviadas, "/admin/combines", "puntuacion"], ["Evaluaciones publicadas", publicadas, "/", "top25"],
  ] as const;
  return (
    <>
      <Encabezado icono="dashboard" etiqueta="Panel de administración" titulo="Dashboard" subtitulo="Resumen de la plataforma" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {kpi.map(([t, v, href, ic]) => (
          <Link key={t} href={href} className="tarjeta group flex items-start justify-between gap-3 p-4 hover:border-marca">
            <span><span className="block text-xs font-semibold uppercase tracking-wider text-suave">{t}</span><span className="num puntos mt-1 block text-4xl text-texto group-hover:text-marca">{v}</span></span>
            <PlacaIcono nombre={ic} tam={40} />
          </Link>
        ))}
      </div>
      <section className="tarjeta mt-6 p-4">
        <Seccion titulo="Atletas por categoría" icono="atletas" />
        {[...dist].sort((a, b) => b[1] - a[1]).map(([n, v]) => (
          <div key={n} className="mb-2 flex items-center gap-3 text-sm"><span className="w-36 truncate">{n}</span><span className="h-3 rounded bg-gradient-to-r from-marca to-emerald-700" style={{ width: `${(v / maxDist) * 60}%` }} /><span className="num text-suave">{v}</span></div>
        ))}
      </section>
      {(equipos ?? []).length > 0 && (
        <section className="tarjeta mt-6 p-4">
          <Seccion titulo="Equipos propuestos por atletas" icono="registro" />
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
