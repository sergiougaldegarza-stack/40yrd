"use client";
import { useActionState } from "react";
import { entrarField } from "./acciones";

export function FormCodigo() {
  const [estado, accion, pendiente] = useActionState(entrarField, undefined);
  return (
    <form action={accion} className="mx-auto mt-10 flex w-full max-w-md flex-col gap-4 text-center">
      <label htmlFor="codigo" className="text-lg font-bold text-suave">Clave del día</label>
      <input id="codigo" name="codigo" autoComplete="off" autoCapitalize="characters" maxLength={7} required
        className="campo h-20 text-center text-4xl font-black uppercase tracking-[0.3em]" placeholder="QRO2026" />
      <button className="btn btn-marca h-16 text-xl font-black" disabled={pendiente}>{pendiente ? "Entrando…" : "ENTRAR"}</button>
      {estado?.error && <p className="text-bajo">{estado.error}</p>}
    </form>
  );
}
