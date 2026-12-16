"use client";
import { useActionState } from "react";
import { recuperar } from "../entrar/acciones";
import { Aviso } from "@/components/ui";
import { CamposAntiBot } from "@/components/CamposAntiBot";

export default function Recuperar() {
  const [estado, accion, pendiente] = useActionState(recuperar, undefined);
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="titulo mb-4 text-xl">Recuperar contraseña</h1>
      <form action={accion} className="tarjeta flex flex-col gap-4 p-6">
        <CamposAntiBot />
        <div>
          <label className="etq" htmlFor="usuario">CURP o pasaporte (atletas) · correo (administradores y coaches)</label>
          <input id="usuario" name="usuario" className="campo" required />
        </div>
        {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
        <button className="btn btn-marca" disabled={pendiente}>Enviar instrucciones</button>
      </form>
    </div>
  );
}
