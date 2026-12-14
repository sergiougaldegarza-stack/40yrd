"use client";
import { useSearchParams } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Logo } from "@/components/Logo";
import { confirmarEnlace } from "./acciones";

function Boton({ texto }: { texto: string }) {
  const { pending } = useFormStatus();
  return <button className="btn btn-marca" disabled={pending}>{pending ? "Un momento…" : texto}</button>;
}

export default function Confirmar() {
  const q = useSearchParams();
  const tipo = q.get("type") ?? "";
  const recuperar = tipo === "recovery";
  return (
    <div className="mx-auto max-w-sm text-center">
      <div className="mb-6"><Logo grande /></div>
      <h1 className="titulo mb-2 text-xl">{recuperar ? "Recupera tu acceso" : "Confirma tu correo"}</h1>
      <p className="mb-6 text-sm text-suave">
        {recuperar ? "Pulsa el botón para elegir una contraseña nueva." : "Pulsa el botón para confirmar tu correo y activar tu cuenta."}
      </p>
      <form action={confirmarEnlace} className="tarjeta flex flex-col gap-4 p-6">
        <input type="hidden" name="token_hash" value={q.get("token_hash") ?? ""} />
        <input type="hidden" name="type" value={tipo} />
        <Boton texto={recuperar ? "Cambiar contraseña" : "Confirmar correo"} />
      </form>
    </div>
  );
}
