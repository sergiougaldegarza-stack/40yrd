"use client";
import { useActionState } from "react";
import { cambiarContrasena } from "../entrar/acciones";
import { Aviso } from "@/components/ui";

export default function CambiarContrasena() {
  const [estado, accion, pendiente] = useActionState(cambiarContrasena, undefined);
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="titulo mb-2 text-xl">Nueva contraseña</h1>
      <p className="mb-4 text-sm text-suave">Mínimo 10 caracteres, con letras y números. Al cambiarla se cierran tus otras sesiones.</p>
      <form action={accion} className="tarjeta flex flex-col gap-4 p-6">
        <div><label className="etq" htmlFor="nueva">Nueva contraseña</label><input id="nueva" name="nueva" type="password" className="campo" autoComplete="new-password" required /></div>
        <div><label className="etq" htmlFor="confirma">Confírmala</label><input id="confirma" name="confirma" type="password" className="campo" autoComplete="new-password" required /></div>
        {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
        <button className="btn btn-marca" disabled={pendiente}>Guardar</button>
      </form>
    </div>
  );
}
