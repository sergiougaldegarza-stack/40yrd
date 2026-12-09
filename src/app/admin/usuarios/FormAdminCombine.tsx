"use client";
import { startTransition, useActionState } from "react";
import { crearAdminCombine } from "../acciones";
import { Aviso } from "@/components/ui";

export function FormAdminCombine() {
  const [estado, accion, pendiente] = useActionState(crearAdminCombine, undefined);
  return (
    <form className="tarjeta grid gap-3 p-5 md:grid-cols-2" onSubmit={(ev) => { ev.preventDefault(); const datos = new FormData(ev.currentTarget); startTransition(() => accion(datos)); }}>
      <div><label className="etq" htmlFor="nombre">Nombre</label><input id="nombre" name="nombre" className="campo" required /></div>
      <div><label className="etq" htmlFor="correo">Correo</label><input id="correo" name="correo" type="email" className="campo" required /></div>
      {estado?.error && <div className="md:col-span-2"><Aviso tipo="error">{estado.error}</Aviso></div>}
      {estado?.ok && <div className="md:col-span-2"><Aviso tipo="ok">{estado.ok}</Aviso></div>}
      <button className="btn btn-marca md:col-span-2" disabled={pendiente}>Dar de alta</button>
    </form>
  );
}
