"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { CONTENIDO } from "@/lib/footballIq/contenido";
import { POSICIONES } from "@/lib/footballIq/niveles";
import { RECORRIDO_QB } from "@/lib/footballIq/recorrido";
import { TarjetasJugadas, type Jugada } from "@/components/footballIq/TarjetasJugadas";

// El avance vive en el dispositivo: el recorrido se pinta solo en el navegador.
const Recorrido = dynamic(() => import("@/components/footballIq/Recorrido").then((m) => m.Recorrido), { ssr: false, loading: () => <p className="text-sm text-suave">Cargando tu recorrido…</p> });

type Vista = "recorrido" | "playbook" | "carreras" | "glosario";
const VISTAS: { v: Vista; t: string }[] = [
  { v: "recorrido", t: "Mi recorrido" }, { v: "playbook", t: "Playbook" }, { v: "carreras", t: "Carreras" }, { v: "glosario", t: "Glosario" },
];
/** Del Playbook en texto quedan las partes que no son la lista de jugadas (mezclas, señales, defensas). */
const playbookTexto = CONTENIDO.playbook.slice(CONTENIDO.playbook.indexOf("<h2>Cómo se mezclan"));

function Html({ h }: { h: string }) {
  // Contenido propio de 40 YRD, generado en el servidor de desarrollo (no viene de usuarios).
  return <div className="iq-html" dangerouslySetInnerHTML={{ __html: h }} />;
}

export function FootballIQ() {
  const [vista, setVista] = useState<Vista>("recorrido");
  const [pos, setPos] = useState("QB");
  return (
    <div className="flex flex-col gap-4">
      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Secciones de Football IQ">
        {VISTAS.map(({ v, t }) => (
          <button key={v} type="button" onClick={() => setVista(v)} aria-pressed={vista === v}
            className={`shrink-0 rounded-lg border px-4 py-2 text-sm font-bold ${vista === v ? "border-marca bg-marca text-fondo" : "border-borde"}`}>{t}</button>
        ))}
      </nav>

      {vista === "recorrido" && (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tu posición">
            {POSICIONES.map((p) => (
              <button key={p.codigo} type="button" onClick={() => setPos(p.codigo)} aria-pressed={pos === p.codigo} title={p.nombre}
                className={`num min-w-12 rounded-lg border-2 px-3 py-1.5 font-black ${pos === p.codigo ? "border-marca bg-marca text-fondo" : "border-borde hover:border-marca"}`}>{p.codigo}</button>
            ))}
          </div>
          <section className="tarjeta p-4">
            {pos === "QB" ? <Recorrido pos="QB" niveles={RECORRIDO_QB} /> : <p className="text-sm text-suave">El recorrido de {POSICIONES.find((p) => p.codigo === pos)?.nombre} viene pronto. Empieza con QB.</p>}
          </section>
        </>
      )}
      {vista === "playbook" && <section className="tarjeta p-5"><p className="mb-3 text-xs text-suave">Toca una jugada para verla en grande.</p><TarjetasJugadas jugadas={[...(CONTENIDO.jugadas as readonly Jugada[])]} /><div className="mt-6"><Html h={playbookTexto} /></div></section>}
      {vista === "carreras" && <section className="tarjeta p-5"><Html h={CONTENIDO.carreras} /></section>}
      {vista === "glosario" && <section className="tarjeta p-5"><Html h={CONTENIDO.glosario} /></section>}
    </div>
  );
}
