"use client";
import { useActionState } from "react";
import { configurarFieldRecord } from "../../acciones";
import { Aviso } from "@/components/ui";

export function FormFieldRecord({ combineId, activo, clave, sugerida }: { combineId: string; activo: boolean; clave: string | null; sugerida: string }) {
  const [estado, accion, pendiente] = useActionState(configurarFieldRecord, undefined);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <form action={accion} className="flex items-end gap-2">
          <input type="hidden" name="combine_id" value={combineId} />
          <input type="hidden" name="accion" value="clave" />
          <div>
            <label className="etq" htmlFor="clave">Clave del día para las tabletas (7 letras o números)</label>
            <input id="clave" name="clave" defaultValue={clave ?? sugerida} maxLength={7} required autoComplete="off"
              className="campo num w-44 text-center text-2xl font-black uppercase tracking-[0.2em]" />
          </div>
          <button className="btn btn-sec" disabled={pendiente}>{activo ? "Cambiar clave" : "Activar"}</button>
        </form>
        {activo && <a href={`/field/abrir/${combineId}`} className="btn btn-marca">▶ Abrir Field Record</a>}
        {activo && (
          <form action={accion}>
            <input type="hidden" name="combine_id" value={combineId} />
            <input type="hidden" name="accion" value="apagar" />
            <button className="btn text-bajo" disabled={pendiente}>Apagar</button>
          </form>
        )}
      </div>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
    </div>
  );
}
