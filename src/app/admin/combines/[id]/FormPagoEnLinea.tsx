"use client";
import { useActionState } from "react";
import { guardarListaSede, guardarVentaEnLinea } from "../../acciones";
import { Aviso } from "@/components/ui";

interface Props {
  combineId: string;
  c: { precio: number | null; inscripciones_abiertas: boolean; inscripcion_cierra: string | null; equipo_sede_id: number | null; descuento_sede_pct: number | null };
  cierraPorOmision: string;
  equipos: { id: number; nombre: string; liga: string }[];
  lista: string;
}

export function FormPagoEnLinea({ combineId, c, cierraPorOmision, equipos, lista }: Props) {
  const [e1, a1, p1] = useActionState(guardarVentaEnLinea, undefined);
  const [e2, a2, p2] = useActionState(guardarListaSede, undefined);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <form action={a1} className="grid gap-3">
        <input type="hidden" name="combine_id" value={combineId} />
        <label className="flex items-center gap-3 font-semibold"><input type="checkbox" name="inscripciones_abiertas" defaultChecked={c.inscripciones_abiertas} className="h-5 w-5 accent-[#00c795]" /> Inscripciones en línea abiertas</label>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="etq" htmlFor="precio">Precio general (MXN, IVA incluido)</label><input id="precio" name="precio" type="number" min={0} step="0.01" defaultValue={c.precio ?? ""} className="campo" /></div>
          <div><label className="etq" htmlFor="inscripcion_cierra">Cierre de inscripciones</label><input id="inscripcion_cierra" name="inscripcion_cierra" type="date" defaultValue={c.inscripcion_cierra ?? ""} className="campo" /><p className="mt-1 text-xs text-suave">Vacío = {cierraPorOmision} (1 semana antes)</p></div>
        </div>
        <div className="grid grid-cols-[1fr_110px] gap-3">
          <div><label className="etq" htmlFor="equipo_sede_id">Equipo sede</label>
            <select id="equipo_sede_id" name="equipo_sede_id" defaultValue={c.equipo_sede_id ?? ""} className="campo"><option value="">Sin equipo sede</option>{equipos.map((e) => <option key={e.id} value={e.id}>{e.nombre} · {e.liga}</option>)}</select></div>
          <div><label className="etq" htmlFor="descuento_sede_pct">Descuento %</label><input id="descuento_sede_pct" name="descuento_sede_pct" type="number" min={0} max={100} step="1" defaultValue={c.descuento_sede_pct ?? 20} className="campo" /></div>
        </div>
        <button className="btn btn-marca" disabled={p1}>Guardar</button>
        {e1?.error && <Aviso tipo="error">{e1.error}</Aviso>}
        {e1?.ok && <Aviso tipo="ok">{e1.ok}</Aviso>}
      </form>
      <form action={a2} className="flex flex-col gap-2">
        <input type="hidden" name="combine_id" value={combineId} />
        <label className="etq" htmlFor="lista">Lista previa del equipo sede: un jugador por renglón, «CURP, Nombre»</label>
        <textarea id="lista" name="lista" rows={7} defaultValue={lista} className="campo font-mono text-xs uppercase" placeholder={"ABCD010101HQTXXX01, Juan Pérez\nEFGH020202HQTXXX02, Luis Gómez"} />
        <p className="text-xs text-suave">El descuento solo se aplica si el atleta es del equipo sede y su CURP está en esta lista. Guardar reemplaza la lista completa.</p>
        <button className="btn btn-sec" disabled={p2}>Guardar lista</button>
        {e2?.error && <Aviso tipo="error">{e2.error}</Aviso>}
        {e2?.ok && <Aviso tipo="ok">{e2.ok}</Aviso>}
      </form>
    </div>
  );
}
