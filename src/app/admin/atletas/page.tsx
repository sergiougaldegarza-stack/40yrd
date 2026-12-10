import { usuarioActual } from "@/lib/auth";
import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Avatar, Encabezado, Seccion, Vacio } from "@/components/ui";
import { aprobarEquipo } from "../acciones";
import { fecha } from "@/lib/formato";
import { SELECT_CONSENTIMIENTO, tieneConsentimiento } from "@/lib/consentimiento";

export const metadata = { title: "Pre-registros" };

export default async function Atletas({ searchParams }: PageProps<"/admin/atletas">) {
  const sp = await searchParams;
  const buscar = String(sp.q ?? "").trim();
  const filtro = String(sp.filtro ?? "");
  const sb = supabaseAdmin();
  const general = (await usuarioActual())?.rol === "admin_general"; // el número de documento solo lo ve el Admin General
  let q = sb.from("atletas").select(`id, nombre_completo, numero_documento, posicion_principal, pais, foto_path, activo, consentimiento_path, creado_en, equipos(nombre), evaluaciones(estado), ${SELECT_CONSENTIMIENTO}`).order("creado_en", { ascending: false }).limit(200);
  if (buscar) q = q.or(`nombre_completo.ilike.%${buscar.replace(/[%,()]/g, "")}%,numero_documento.ilike.%${buscar.replace(/[%,()]/g, "").toUpperCase()}%`);
  const [{ data }, { data: equipos }] = await Promise.all([q, sb.from("equipos").select("id, nombre, ligas(nombre)").eq("aprobado", false)]);
  let lista = data ?? [];
  if (filtro === "sin_combine") lista = lista.filter((a) => (a.evaluaciones ?? []).length === 0);
  if (filtro === "completos") lista = lista.filter((a) => tieneConsentimiento(a) && (a.evaluaciones as { estado: string }[]).some((e) => e.estado === "publicada"));
  const chip = (f: string, t: string) => <Link href={`/admin/atletas?filtro=${f}${buscar ? `&q=${buscar}` : ""}`} className={`rounded-full border px-3 py-1 text-sm ${filtro === f ? "border-marca text-marca" : "border-borde text-suave"}`}>{t}</Link>;
  return (
    <>
      <Encabezado icono="atletas" etiqueta="Panel de administración" titulo="Pre-registros" subtitulo="Pre-registros, Fichas Combine y hojas de consentimiento" />
      {(equipos ?? []).length > 0 && (
        <section className="tarjeta mb-6 p-4">
          <Seccion titulo="Equipos propuestos por atletas" icono="registro" />
          {(equipos ?? []).map((e) => (
            <form key={e.id} action={aprobarEquipo} className="flex items-center justify-between border-t border-borde py-2 first:border-0">
              <span>{e.nombre} <span className="text-suave">· {(e.ligas as unknown as { nombre: string })?.nombre}</span></span>
              <input type="hidden" name="equipo_id" value={e.id} /><button className="btn btn-sec">Aprobar</button>
            </form>
          ))}
        </section>
      )}
      <form className="mb-3 flex gap-2"><input name="q" defaultValue={buscar} placeholder="Buscar por nombre o documento" className="campo" /><input type="hidden" name="filtro" value={filtro} /><button className="btn btn-sec">Buscar</button></form>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {chip("", "Todos")}{chip("sin_combine", "Pre-registros sin Combine")}{chip("completos", "Perfiles completos")}
        {/* Lista en Excel para recibir a los atletas el día del Combine; respeta búsqueda y filtro (Checo 2026-12-10). */}
        <a href={`/admin/atletas/excel?${new URLSearchParams({ filtro, q: buscar })}`} className="btn btn-sec ml-auto min-h-9 text-sm" download>
          <FileSpreadsheet size={16} aria-hidden /> Descargar Excel
        </a>
      </div>
      {lista.length === 0 ? <Vacio icono="atletas" titulo="No hay atletas con ese filtro" /> : (
        <div className="flex flex-col gap-2">
          {lista.map((a) => {
            const evs = (a.evaluaciones ?? []) as { estado: string }[];
            const completo = tieneConsentimiento(a) && evs.some((e) => e.estado === "publicada");
            return (
              <Link key={a.id} href={`/admin/atletas/${a.id}`} className="tarjeta flex items-center gap-3 p-3 hover:border-marca">
                <Avatar nombre={a.nombre_completo} foto={a.foto_path} pais={a.pais} tam={40} />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{a.nombre_completo}{!a.activo && <span className="ml-2 text-xs text-bajo">Desactivado</span>}</span>
                  <span className="block truncate text-xs text-suave">{general ? `${a.numero_documento} · ` : ""}{a.posicion_principal} · {(a.equipos as unknown as { nombre: string } | null)?.nombre ?? "Sin equipo"} · {fecha(a.creado_en)}</span></span>
                <span className={`text-xs font-semibold ${completo ? "text-excelente" : "text-suave"}`}>{completo ? "Completo" : "Pre-registro"}</span>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
