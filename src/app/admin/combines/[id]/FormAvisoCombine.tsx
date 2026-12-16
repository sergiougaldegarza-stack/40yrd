"use client";
import { useActionState } from "react";
import { enviarAvisoATodos, probarAvisoCombine } from "../../acciones";
import { Aviso } from "@/components/ui";

interface Props {
  combineId: string;
  listo: boolean;
  enviadoEn: string | null;
  repite: number;
  primero: number;
}

export function FormAvisoCombine({ combineId, listo, enviadoEn, repite, primero }: Props) {
  const [e1, a1, p1] = useActionState(probarAvisoCombine, undefined);
  const [e2, a2, p2] = useActionState(enviarAvisoATodos, undefined);
  return (
    <div className="grid gap-4">
      <p className="num text-sm">
        Le llegaría a <b>{repite + primero}</b> atletas: <b>{repite}</b> que ya vivieron un Combine («Mejora tus marcas») y <b>{primero}</b> Pre-registros sin Combine («Aparta tu lugar»).
      </p>
      <form action={a1} className="flex flex-wrap items-center gap-3">
        <input type="hidden" name="combine_id" value={combineId} />
        <button className="btn btn-sec" disabled={p1}>{p1 ? "Enviando…" : "Enviarme una prueba"}</button>
        <span className="text-xs text-suave">Te llegan las 2 versiones a tu correo. No se manda nada a los atletas.</span>
      </form>
      {e1?.error && <Aviso tipo="error">{e1.error}</Aviso>}
      {e1?.ok && <Aviso tipo="ok">{e1.ok}</Aviso>}
      {enviadoEn ? (
        <Aviso tipo="ok">El aviso ya se envió el {new Date(enviadoEn).toLocaleString("es-MX", { timeZone: "America/Mexico_City", dateStyle: "long", timeStyle: "short" })}. Solo se manda una vez por Combine.</Aviso>
      ) : (
        <form action={a2} className="grid gap-3 border-t border-borde pt-4">
          <input type="hidden" name="combine_id" value={combineId} />
          {!listo && <p className="text-xs text-normal">Para enviarlo, el Combine debe estar publicado, con precio y con las inscripciones en línea abiertas.</p>}
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="confirmo" disabled={!listo} className="h-5 w-5 accent-[#00c795]" /> Ya revisé la prueba. Enviar el aviso a todos los atletas (solo se puede una vez).</label>
          <div><button className="btn btn-marca" disabled={!listo || p2}>{p2 ? "Enviando…" : "Enviar aviso a todos"}</button></div>
          {e2?.error && <Aviso tipo="error">{e2.error}</Aviso>}
          {e2?.ok && <Aviso tipo="ok">{e2.ok}</Aviso>}
        </form>
      )}
    </div>
  );
}
