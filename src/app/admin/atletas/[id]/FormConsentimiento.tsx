"use client";
import { useActionState } from "react";
import { cargarConsentimiento } from "../../acciones";
import { Aviso } from "@/components/ui";

export function FormConsentimiento({ atletaId }: { atletaId: string }) {
  const [estado, accion, pendiente] = useActionState(cargarConsentimiento, undefined);
  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="atleta_id" value={atletaId} />
      <input name="archivo" type="file" accept="application/pdf,image/jpeg,image/png" className="campo py-2" required />
      <button className="btn btn-sec" disabled={pendiente}>{pendiente ? "Subiendo…" : "Cargar hoja firmada"}</button>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
    </form>
  );
}
