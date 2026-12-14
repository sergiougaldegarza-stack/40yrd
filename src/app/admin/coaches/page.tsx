import { requiereRol } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Encabezado, Vacio } from "@/components/ui";
import { fecha } from "@/lib/formato";
import { FormRevision } from "./FormRevision";

export const metadata = { title: "Coaches" };

const ESTADO: Record<string, string> = { pendiente: "Pendiente", activo: "Aprobado", rechazado: "Rechazado", suspendido: "Suspendido", desactivado: "Desactivado" };
const hora = (t: string) => new Date(t).toLocaleString("es-MX", { timeZone: "America/Mexico_City", dateStyle: "medium", timeStyle: "short" });

/** Coaches (solo Admin General, Checo 2026-12-14): solicitudes, coaches y bitácora de descargas de Coach Data. */
export default async function Coaches() {
  await requiereRol("admin_general");
  const sb = supabaseAdmin();
  const [{ data: coaches }, { data: descargas }] = await Promise.all([
    sb.from("coaches").select("usuario_id, nombre, correo, pais, ciudad, organizacion, puesto, credencial_path, correo_confirmado_en, creado_en, revisado_en, motivo_rechazo, usuarios(estado)").order("creado_en", { ascending: false }),
    sb.from("descargas_coach_data").select("id, rol, num_atletas, ip, creado_en, usuarios(nombre, correo_contacto), combines(folio, nombre)").order("creado_en", { ascending: false }).limit(200),
  ]);
  const lista = (coaches ?? []).map((c) => ({ ...c, estado: (c.usuarios as unknown as { estado: string } | null)?.estado ?? "pendiente" }));
  // Enlaces temporales (10 min) a las credenciales privadas
  const firmadas = new Map<string, string>();
  const paths = lista.map((c) => c.credencial_path);
  if (paths.length) {
    const { data } = await sb.storage.from("credenciales").createSignedUrls(paths, 600);
    (data ?? []).forEach((d) => d.path && d.signedUrl && firmadas.set(d.path, d.signedUrl));
  }
  const pendientes = lista.filter((c) => c.estado === "pendiente");
  const resto = lista.filter((c) => c.estado !== "pendiente");

  const Tarjeta = ({ c, revisar }: { c: (typeof lista)[number]; revisar?: boolean }) => (
    <div className="tarjeta flex flex-col gap-2 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span><span className="font-semibold">{c.nombre}</span> <span className="text-sm text-suave">· {c.puesto} · {c.organizacion}</span></span>
        <span className="text-xs text-suave">{ESTADO[c.estado] ?? c.estado} · solicitó {fecha(c.creado_en)}</span>
      </div>
      <div className="text-sm text-suave">{c.correo} <span className={c.correo_confirmado_en ? "text-marca" : "text-normal"}>({c.correo_confirmado_en ? "correo confirmado" : "correo sin confirmar"})</span> · {c.ciudad}, {c.pais}
        {firmadas.get(c.credencial_path) && <> · <a href={firmadas.get(c.credencial_path)} target="_blank" rel="noopener noreferrer" className="text-marca underline">Ver credencial</a></>}
      </div>
      {c.motivo_rechazo && <div className="text-xs text-bajo">Motivo del rechazo: {c.motivo_rechazo}</div>}
      {revisar && <FormRevision id={c.usuario_id} />}
    </div>
  );

  return (
    <>
      <Encabezado icono="coaches" etiqueta="Solo Admin General" titulo="Coaches" subtitulo="Solicitudes de acceso, coaches aprobados y bitácora de descargas de Coach Data" />
      <h2 className="titulo mb-3 text-lg">Solicitudes pendientes</h2>
      {pendientes.length === 0 ? <Vacio icono="coaches" titulo="Sin solicitudes pendientes" texto="Cuando un coach se registre en «Soy Coach», aparecerá aquí con su credencial." />
        : <div className="mb-8 flex flex-col gap-2">{pendientes.map((c) => <Tarjeta key={c.usuario_id} c={c} revisar />)}</div>}

      {resto.length > 0 && (<>
        <h2 className="titulo mb-3 mt-8 text-lg">Coaches revisados</h2>
        <div className="mb-8 flex flex-col gap-2">{resto.map((c) => <Tarjeta key={c.usuario_id} c={c} />)}</div>
        <p className="-mt-6 mb-8 text-xs text-suave">Para suspender o reactivar a un coach aprobado usa la sección Usuarios.</p>
      </>)}

      <h2 className="titulo mb-3 mt-8 text-lg">Bitácora de descargas · Coach Data</h2>
      {(descargas ?? []).length === 0 ? <p className="text-sm text-suave">Aún no hay descargas.</p> : (
        <div className="tarjeta overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-suave"><tr><th className="p-3">Cuándo</th><th className="p-3">Quién</th><th className="p-3">Combine</th><th className="p-3 text-right">Atletas</th><th className="p-3">IP</th></tr></thead>
            <tbody>
              {(descargas ?? []).map((d) => {
                const quien = d.usuarios as unknown as { nombre: string; correo_contacto: string } | null;
                const co = d.combines as unknown as { folio: string; nombre: string } | null;
                return (
                  <tr key={d.id} className="border-t border-borde">
                    <td className="num p-3 whitespace-nowrap">{hora(d.creado_en)}</td>
                    <td className="p-3">{quien?.nombre} <span className="text-xs text-suave">· {d.rol === "coach" ? "Coach" : "Admin General"} · {quien?.correo_contacto}</span></td>
                    <td className="p-3">{co?.nombre} <span className="text-xs text-suave">· {co?.folio}</span></td>
                    <td className="num p-3 text-right">{d.num_atletas}</td>
                    <td className="num p-3 text-xs text-suave">{d.ip ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
