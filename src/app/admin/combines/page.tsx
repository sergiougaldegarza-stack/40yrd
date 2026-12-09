import Link from "next/link";
import { usuarioActual } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Encabezado, Vacio } from "@/components/ui";
import { fecha } from "@/lib/formato";
import { FormCombine } from "./FormCombine";

export const metadata = { title: "Combines" };

export default async function Combines() {
  const u = await usuarioActual();
  const sb = supabaseAdmin();
  let q = sb.from("combines").select("id, folio, nombre, ciudad, sede, fecha, tipo, publicado, evaluaciones(estado)").order("fecha", { ascending: false });
  if (u?.rol === "admin_combine") q = q.eq("admin_combine_id", u.id);
  const { data } = await q;
  const { data: admins } = await sb.from("usuarios").select("id, nombre").eq("rol", "admin_combine").eq("estado", "activo");
  return (
    <>
      <Encabezado icono="combines" etiqueta="Panel de administración" titulo="Combines" subtitulo="Inscritos, plantilla de captura, revisión y publicación" />
      {(data ?? []).length === 0 ? (
        <Vacio icono="combines" titulo="Aún no hay Combines" texto={u?.rol === "admin_general" ? "Crea el primero abajo." : "El Administrador General te asignará uno."} />
      ) : (
        <div className="flex flex-col gap-2">
          {(data ?? []).map((c) => {
            const evs = (c.evaluaciones ?? []) as { estado: string }[];
            const n = (e: string) => evs.filter((x) => x.estado === e).length;
            return (
              <Link key={c.id} href={`/admin/combines/${c.id}`} className="tarjeta flex flex-wrap items-center justify-between gap-2 p-4 hover:border-marca">
                <span><span className="font-semibold">{c.nombre}</span> <span className="text-suave">· {c.folio} · {c.ciudad} · {fecha(c.fecha)}</span></span>
                <span className="num text-sm text-suave">Borrador {n("borrador")} · Enviadas {n("enviada")} · Publicadas {n("publicada")}</span>
              </Link>
            );
          })}
        </div>
      )}
      {u?.rol === "admin_general" && (
        <section className="mt-8">
          <h2 className="titulo mb-3 text-lg">Nuevo Combine</h2>
          <FormCombine admins={admins ?? []} />
        </section>
      )}
    </>
  );
}
