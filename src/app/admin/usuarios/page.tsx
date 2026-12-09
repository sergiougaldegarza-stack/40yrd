import { requiereRol } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Encabezado } from "@/components/ui";
import { cambiarEstadoUsuario } from "../acciones";
import { FormAdminCombine } from "./FormAdminCombine";

export const metadata = { title: "Usuarios" };
const nombreRol: Record<string, string> = { admin_general: "Administrador General", admin_combine: "Administrador de Combine", coach: "Coach" };

export default async function Usuarios() {
  const u = await requiereRol("admin_general");
  const { data } = await supabaseAdmin().from("usuarios").select("id, nombre, correo_contacto, rol, estado").neq("rol", "atleta").order("creado_en");
  return (
    <>
      <Encabezado icono="usuarios" etiqueta="Solo Admin General" titulo="Usuarios" subtitulo="Administradores de Combine y otras cuentas" />
      <div className="mb-8 flex flex-col gap-2">
        {(data ?? []).map((x) => (
          <div key={x.id} className="tarjeta flex flex-wrap items-center justify-between gap-2 p-3">
            <span><span className="font-semibold">{x.nombre}</span> <span className="text-sm text-suave">· {x.correo_contacto} · {nombreRol[x.rol]} · {x.estado}</span></span>
            {x.id !== u.id && (
              <form action={cambiarEstadoUsuario} className="flex gap-2">
                <input type="hidden" name="usuario_id" value={x.id} />
                <input type="hidden" name="estado" value={x.estado === "activo" ? "suspendido" : "activo"} />
                <input name="motivo" placeholder="Motivo" className="campo min-h-9 w-36 py-1 text-sm" required />
                <button className="btn btn-sec min-h-9">{x.estado === "activo" ? "Suspender" : "Reactivar"}</button>
              </form>
            )}
          </div>
        ))}
      </div>
      <h2 className="titulo mb-3 text-lg">Nuevo Administrador de Combine</h2>
      <FormAdminCombine />
    </>
  );
}
