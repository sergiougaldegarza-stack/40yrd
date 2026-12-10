"use client";
import { useActionState } from "react";
import Link from "next/link";
import { cargarDrills, cargarPlantilla, inscribir } from "../../acciones";
import { Aviso } from "@/components/ui";

const colorEstado: Record<string, string> = { LISTO: "text-excelente", "LISTO CON AVISOS": "text-normal", REVISAR: "text-bajo" };

export function FormInscribir({ combineId }: { combineId: string }) {
  const [estado, accion, pendiente] = useActionState(inscribir, undefined);
  return (
    <form action={accion} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="combine_id" value={combineId} />
      <div className="min-w-56 flex-1"><label className="etq" htmlFor="documento">CURP o pasaporte del atleta</label><input id="documento" name="documento" className="campo uppercase" required /></div>
      <div><label className="etq" htmlFor="pago">Pago</label><select id="pago" name="pago" className="campo"><option>Pendiente</option><option>Por validar</option><option>Pagado</option></select></div>
      <button className="btn btn-sec" disabled={pendiente}>Inscribir</button>
      {estado?.error && <div className="w-full"><Aviso tipo="error">{estado.error}</Aviso></div>}
      {estado?.ok && <div className="w-full"><Aviso tipo="ok">{estado.ok}</Aviso></div>}
    </form>
  );
}

export function FormCarga({ combineId }: { combineId: string }) {
  const [estado, accion, pendiente] = useActionState(cargarPlantilla, undefined);
  return (
    <div className="flex flex-col gap-3">
      <form action={accion} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="combine_id" value={combineId} />
        <div className="flex-1"><label className="etq" htmlFor="archivo">Plantilla llena (.xlsx)</label><input id="archivo" name="archivo" type="file" accept=".xlsx" className="campo py-2" required /></div>
        <button className="btn btn-marca" disabled={pendiente}>{pendiente ? "Revisando…" : "Cargar y revisar"}</button>
      </form>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
      {estado?.filas && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-suave"><tr><th className="py-2">Fila</th><th>Folio</th><th>Atleta</th><th>Estado</th><th>Alertas</th></tr></thead>
            <tbody>
              {estado.filas.map((f) => (
                <tr key={f.fila} className="border-t border-borde align-top">
                  <td className="num py-2">{f.fila}</td><td className="num">{f.folio}</td><td>{f.nombre}</td>
                  <td className={`font-semibold ${colorEstado[f.estado] ?? "text-suave"}`}>{f.estado}</td>
                  <td className="text-xs text-suave">{f.alertas.join("; ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function FormDrills({ combineId }: { combineId: string }) {
  const [estado, accion, pendiente] = useActionState(cargarDrills, undefined);
  return (
    <div className="flex flex-col gap-3">
      <form action={accion} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="combine_id" value={combineId} />
        <div className="flex-1"><label className="etq" htmlFor="archivo_drills">Formato de Position Drills lleno (.xlsx)</label><input id="archivo_drills" name="archivo" type="file" accept=".xlsx" className="campo py-2" required /></div>
        <button className="btn btn-marca" disabled={pendiente}>{pendiente ? "Revisando…" : "Cargar Position Drills"}</button>
      </form>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
      {estado?.errores && estado.errores.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-suave"><tr><th className="py-2">Hoja</th><th>Renglón</th><th>Error</th></tr></thead>
            <tbody>
              {estado.errores.map((e, k) => (
                <tr key={k} className="border-t border-borde align-top">
                  <td className="py-2 font-semibold">{e.hoja}</td><td className="num">{e.fila}</td><td className="text-bajo">{e.mensaje}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function EnlaceEvaluacion({ id, children }: { id: string; children: React.ReactNode }) {
  return <Link href={`/admin/evaluaciones/${id}`} className="hover:text-marca">{children}</Link>;
}
