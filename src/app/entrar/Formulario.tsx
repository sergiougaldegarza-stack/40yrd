"use client";
import { useActionState } from "react";
import Link from "next/link";
import { entrar } from "./acciones";
import { Aviso } from "@/components/ui";
import { CampoContrasena } from "@/components/CampoContrasena";

export function FormularioEntrar() {
  const [estado, accion, pendiente] = useActionState(entrar, undefined);
  return (
    <form action={accion} className="tarjeta flex flex-col gap-4 p-6">
      <div>
        <label className="etq" htmlFor="usuario">CURP o pasaporte (atletas) · correo (administradores y coaches)</label>
        <input id="usuario" name="usuario" className="campo" autoComplete="username" required autoCapitalize="characters" />
      </div>
      <div>
        <label className="etq" htmlFor="contrasena">Contraseña</label>
        <CampoContrasena id="contrasena" autoComplete="current-password" />
      </div>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <button className="btn btn-marca" disabled={pendiente}>{pendiente ? "Entrando…" : "Entrar"}</button>
      <div className="flex justify-between text-sm text-suave">
        <Link href="/recuperar" className="hover:text-texto">¿Olvidaste tu contraseña?</Link>
        <Link href="/registro" className="hover:text-texto">Hacer mi Pre-registro</Link>
      </div>
    </form>
  );
}
