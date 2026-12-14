"use client";
import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { entrar } from "./acciones";
import { Aviso } from "@/components/ui";
import { CampoContrasena } from "@/components/CampoContrasena";

export function FormularioEntrar() {
  const [estado, accion, pendiente] = useActionState(entrar, undefined);
  const q = useSearchParams();
  const vencido = q.get("enlace") === "vencido";
  const confirmado = q.get("correo") === "confirmado";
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
      {vencido && !estado && <Aviso tipo="error">El enlace ya se usó o venció. Pide uno nuevo en «¿Olvidaste tu contraseña?».</Aviso>}
      {confirmado && !estado && <Aviso tipo="ok">Correo confirmado. Tu acceso de Coach queda pendiente de aprobación; te avisaremos por correo.</Aviso>}
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <button className="btn btn-marca" disabled={pendiente}>{pendiente ? "Entrando…" : "Entrar"}</button>
      <div className="flex justify-between text-sm text-suave">
        <Link href="/recuperar" className="hover:text-texto">¿Olvidaste tu contraseña?</Link>
        <Link href="/registro" className="hover:text-texto">Hacer mi Pre-registro</Link>
      </div>
      <Link href="/registro-coach" className="text-center text-sm text-suave hover:text-texto">¿Eres coach? <span className="text-marca">Solicita tu acceso</span></Link>
    </form>
  );
}
