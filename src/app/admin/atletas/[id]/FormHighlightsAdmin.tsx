"use client";
import { useActionState } from "react";
import { guardarHighlightsAdmin } from "../../acciones";
import { Aviso } from "@/components/ui";

export function FormHighlightsAdmin({ atletaId, url }: { atletaId: string; url: string | null }) {
  const [estado, accion, pendiente] = useActionState(guardarHighlightsAdmin, undefined);
  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="atleta_id" value={atletaId} />
      <input name="highlights_url" type="text" inputMode="url" defaultValue={url ?? ""} key={url ?? ""} placeholder="https://…" maxLength={500} className="campo" />
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-sec" disabled={pendiente}>Guardar link</button>
        {url && <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-sec">Abrir</a>}
        {url && <button name="quitar" value="1" className="btn btn-sec" disabled={pendiente}>Quitar link</button>}
      </div>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
    </form>
  );
}
