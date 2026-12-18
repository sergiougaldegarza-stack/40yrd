"use client";
import { useActionState, useRef, useState } from "react";
import { FileText } from "lucide-react";
import { DocumentoLegal } from "@/components/DocumentoLegal";
import { FECHA_LEGAL, partesLegales, TEXTO_ACEPTACION_COACH } from "@/lib/documentoLegal";
import { aceptarReglasCoach } from "./acciones";

/** Casilla única de las Reglas para Coaches: se habilita al leerlas y se acepta una sola vez. */
export function ReglasCoach() {
  const [estado, accion, pendiente] = useActionState(aceptarReglasCoach, undefined);
  const [leido, setLeido] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  return (
    <form action={accion} className="mb-4 rounded-2xl border border-marca/45 bg-marca/5 p-5">
      <h2 className="font-bold">📋 Reglas para Coaches</h2>
      <p className="mt-1 text-sm text-suave">Tu cuenta se creó antes de las Reglas para Coaches. Léelas y acéptalas una sola vez para descargar Coach Data o escribir a un atleta.</p>
      <button type="button" onClick={() => dialogo.current?.showModal()} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-marca underline">
        <FileText size={16} aria-hidden /> {leido ? "Volver a leer" : "Leer"} las Reglas para Coaches
      </button>
      <label className={`mt-3 flex items-start gap-3 text-sm ${leido ? "" : "opacity-50"}`}>
        <input type="checkbox" name="acepta_reglas" required disabled={!leido} className="mt-1 h-5 w-5 shrink-0 accent-[#00c795]" />
        <span>{TEXTO_ACEPTACION_COACH}{!leido && <span className="block text-xs text-suave">Primero abre y lee las Reglas para poder marcar la casilla.</span>}</span>
      </label>
      {estado?.error && <p className="mt-2 text-xs text-bajo">{estado.error}</p>}
      <button className="btn btn-marca mt-3" disabled={pendiente || !leido}>{pendiente ? "Guardando…" : "Aceptar y continuar"}</button>
      <dialog ref={dialogo} onClose={() => setLeido(true)} className="m-auto max-h-[85vh] w-[min(42rem,92vw)] rounded-2xl border border-borde bg-[#0f172a] p-0 text-texto backdrop:bg-black/70">
        <div className="flex max-h-[85vh] flex-col">
          <div className="border-b border-borde p-5">
            <h2 className="titulo text-lg text-marca">Reglas para Coaches</h2>
            <p className="mt-1 text-xs text-suave">Versión 1.0 · {FECHA_LEGAL} · Documento completo en <a href="/privacidad#parte-v" target="_blank" className="text-marca underline">40yrd.mx/privacidad</a></p>
          </div>
          <div className="barra-fina overflow-y-auto p-5"><DocumentoLegal compacto bloques={partesLegales("Parte V").slice(1)} /></div>
          <div className="border-t border-borde p-4">
            <button type="button" onClick={() => dialogo.current?.close()} className="btn btn-marca w-full">He leído las Reglas · Cerrar</button>
          </div>
        </div>
      </dialog>
    </form>
  );
}
