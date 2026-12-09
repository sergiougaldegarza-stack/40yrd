"use client";
import { startTransition, useActionState } from "react";
import { crearCombine } from "../acciones";
import { Aviso } from "@/components/ui";

export function FormCombine({ admins }: { admins: { id: string; nombre: string }[] }) {
  const [estado, accion, pendiente] = useActionState(crearCombine, undefined);
  const c = (n: string, t: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label className="etq" htmlFor={n}>{t}</label><input id={n} name={n} className="campo" {...extra} /></div>
  );
  return (
    <form className="tarjeta grid gap-4 p-5 md:grid-cols-2" onSubmit={(ev) => { ev.preventDefault(); const datos = new FormData(ev.currentTarget); startTransition(() => accion(datos)); }}>
      {c("folio", "Folio (ej. QRO-2027-01)", { required: true })}
      {c("nombre", "Nombre", { required: true, placeholder: "Combine piloto Querétaro" })}
      {c("ciudad", "Ciudad", { required: true, defaultValue: "Querétaro" })}
      {c("sede", "Sede", { required: true })}
      {c("fecha", "Fecha", { type: "date", required: true })}
      {c("hora_inicio", "Hora de inicio", { type: "time" })}
      {c("cupo", "Cupo total", { type: "number", min: 1 })}
      {c("precio", "Precio (MXN, pendiente)", { type: "number", min: 0, step: "0.01" })}
      <div><label className="etq" htmlFor="tipo">Tipo</label><select id="tipo" name="tipo" className="campo"><option>Propio</option><option>Por invitación</option></select></div>
      {c("invita", "Liga o equipo que invita (si aplica)")}
      <div><label className="etq" htmlFor="admin_combine_id">Administrador de Combine responsable</label>
        <select id="admin_combine_id" name="admin_combine_id" className="campo"><option value="">Yo mismo</option>{admins.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></div>
      <label className="flex items-center gap-3 self-end pb-3"><input type="checkbox" name="publicado" className="h-5 w-5 accent-[#00c795]" /> Mostrar en el calendario público</label>
      {estado?.error && <div className="md:col-span-2"><Aviso tipo="error">{estado.error}</Aviso></div>}
      <button className="btn btn-marca md:col-span-2" disabled={pendiente}>Crear Combine</button>
    </form>
  );
}
