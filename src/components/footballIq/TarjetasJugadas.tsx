"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Campo } from "./Campo";
import { FORMACIONES, JUGADAS_MUESTRA, type Diagrama } from "@/lib/footballIq/formaciones";
import { NIVELES } from "@/lib/footballIq/niveles";

export type Jugada = { nivel: string; nombre: string; desde: string; contra: string; reconoce: string; quien: string };

const FORM: Record<string, string> = { "11 personal": "Personal 11", "12 personal": "Personal 12", "21 personal": "Personal 21", "Shotgun": "Shotgun 2x2" };
/** Diagrama de la jugada si ya está dibujada; si no, el de su formación. */
function diagrama(j: Jugada): { d: Diagrama; propio: boolean } | null {
  const propio = JUGADAS_MUESTRA.find((m) => m.nombre.toLowerCase().startsWith(j.nombre.toLowerCase() + " "));
  if (propio) return { d: propio, propio: true };
  for (const f of j.desde.split(",").map((x) => x.trim())) {
    const n = (FORM[f] ?? f).toLowerCase();
    const d = FORMACIONES.find((x) => x.nombre.toLowerCase() === n || n.startsWith(x.nombre.toLowerCase() + " "));
    if (d) return { d, propio: false };
  }
  return null;
}

function Detalle({ j, cerrar }: { j: Jugada; cerrar: () => void }) {
  const g = diagrama(j);
  const clave = g?.propio ? g.d.clave : null;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [cerrar]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" onClick={cerrar} role="dialog" aria-modal aria-label={j.nombre}>
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-borde bg-tarjeta p-4 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div><p className="text-xs text-suave">{j.nivel}</p><h3 className="text-xl font-black">{j.nombre}</h3></div>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="rounded-lg border border-borde p-2"><X size={18} /></button>
        </div>
        {g && <Campo d={g.d} />}
        {g && !g.propio && <p className="mt-1 text-[11px] text-suave">Formación {g.d.nombre}. El dibujo de la jugada completa viene pronto.</p>}
        {clave && <p className="mt-3 rounded-lg border border-oro/50 bg-oro/10 px-3 py-2 text-sm font-semibold text-oro">◎ {clave}</p>}
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-xs text-suave">Formación</dt><dd className="font-semibold">{j.desde}</dd></div>
          <div><dt className="text-xs text-suave">Contra</dt><dd className="font-semibold">{j.contra}</dd></div>
          <div className="col-span-2"><dt className="text-xs text-suave">Qué reconoces</dt><dd className="font-semibold">{j.reconoce}</dd></div>
          {g?.propio && <div className="col-span-2"><dt className="text-xs text-suave">Cómo funciona</dt><dd>{g.d.nota}</dd></div>}
          <div className="col-span-2"><dt className="text-xs text-suave">Quién la usó</dt><dd>{j.quien}</dd></div>
        </dl>
      </div>
    </div>
  );
}

/** Lista de tarjetas por nivel: miniatura, nombre y qué leer; al tocar se abre en grande. */
export function TarjetasJugadas({ jugadas }: { jugadas: Jugada[] }) {
  const [abierta, setAbierta] = useState<Jugada | null>(null);
  return (
    <div className="flex flex-col gap-5">
      {NIVELES.map((n) => {
        const l = jugadas.filter((j) => j.nivel === n.nombre);
        if (!l.length) return null;
        return (
          <div key={n.nombre}>
            <h4 className="mb-2 text-sm font-black" style={{ color: n.color }}>{n.nombre} · {l.length} jugadas</h4>
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
              {l.map((j) => {
                const g = diagrama(j);
                return (
                  <button key={j.nombre} type="button" onClick={() => setAbierta(j)} className="overflow-hidden rounded-xl border border-borde bg-[#0b1222] text-left hover:border-marca">
                    <div className="pointer-events-none p-1.5">{g ? <Campo d={g.d} /> : <div className="h-16 rounded-lg bg-[#0b4733]" />}</div>
                    <div className="px-2.5 pb-2.5">
                      <b className="block text-sm leading-tight">{j.nombre}</b>
                      <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-suave">{j.reconoce}</span>
                      {g?.propio && <span className="mt-1 inline-block rounded bg-oro/15 px-1.5 text-[10px] font-bold text-oro">Jugada dibujada</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      {abierta && <Detalle j={abierta} cerrar={() => setAbierta(null)} />}
    </div>
  );
}
