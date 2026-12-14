"use client";
import { useActionState } from "react";
import { revisarCoach } from "./acciones";
import { Aviso } from "@/components/ui";

export function FormRevision({ id }: { id: string }) {
  const [estado, accion, pendiente] = useActionState(revisarCoach, undefined);
  if (estado?.ok) return <Aviso tipo="ok">{estado.ok}</Aviso>;
  return (
    <form action={accion} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="usuario_id" value={id} />
      <button name="decision" value="aprobar" className="btn btn-marca min-h-9" disabled={pendiente}>Aprobar</button>
      <input name="motivo" placeholder="Motivo (para rechazar)" className="campo min-h-9 w-56 py-1 text-sm" maxLength={300} />
      <button name="decision" value="rechazar" className="btn btn-sec min-h-9" disabled={pendiente}>Rechazar</button>
      {estado?.error && <span className="w-full"><Aviso tipo="error">{estado.error}</Aviso></span>}
    </form>
  );
}
