"use client";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { toPng } from "html-to-image";
import { Logo } from "./Logo";
import { Estrellas, NivelPill } from "./ui";
import { GoldStandard, InsigniaPrueba, ORDEN_INSIGNIAS, type Insignia } from "./Insignias";
import type { Nivel } from "@/lib/scoring";

export interface DatosTarjeta {
  nombre: string; foto: string | null; posicion: string; equipo: string | null; liga: string | null;
  categoria: string | null; combine: string; ciudad: string; anio: number; puntuacion: number; estrellas: number;
  lugar?: number; ruta?: string; holo?: boolean; insignias?: Insignia[]; logro?: { lugar: number; combine: string }; medidas: { etiqueta: string; valor: string }[];
  pruebas: { nombre: string; valor: string; porcentaje: number | null; nivel: Nivel | null }[];
}

/** Tamaño del nombre del equipo según su largo, para que llene el renglón sin cortarse. */
function tamEquipo(e: string) {
  const n = e.length;
  return n <= 12 ? "text-2xl" : n <= 16 ? "text-xl" : n <= 20 ? "text-lg" : n <= 26 ? "text-base" : "text-sm";
}

/** Talent Card del atleta (antes "tarjeta coleccionable", Módulo 10 sección 7.1; nombre decidido por Checo 2026-12-09). */
export function TalentCard({ d }: { d: DatosTarjeta }) {
  const [volteada, setVolteada] = useState(false);
  const frente = useRef<HTMLDivElement>(null);
  const reverso = useRef<HTMLDivElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const [qr, setQr] = useState<string | null>(null);
  // QR al perfil público del atleta (la página de verificación de autenticidad queda para la fase posterior).
  useEffect(() => {
    if (!d.ruta) return;
    QRCode.toDataURL(`${window.location.origin}${d.ruta}`, { margin: 1, width: 160, color: { dark: "#0f172a", light: "#ffffff" } }).then(setQr).catch(() => setQr(null));
  }, [d.ruta]);
  // Holográfica: la evaluación de esta tarjeta entró al TOP 25 al publicarse; queda así para siempre (Checo 2026-12-09).
  const holo = !!d.holo;

  function mover(ev: React.PointerEvent<HTMLDivElement>) {
    const el = caja.current;
    if (!el || !holo) return;
    const r = el.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width;
    const y = (ev.clientY - r.top) / r.height;
    el.style.setProperty("--px", `${x * 100}%`);
    el.style.setProperty("--py", `${y * 100}%`);
    el.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 14}deg`);
    el.classList.add("activa");
  }
  function soltar() {
    const el = caja.current;
    if (!el) return;
    ["--px", "--py", "--rx", "--ry"].forEach((v) => el.style.removeProperty(v));
    el.classList.remove("activa");
  }
  const partes = d.nombre.trim().split(/\s+/);
  const nombre = partes.slice(0, Math.max(1, partes.length - 2)).join(" ");
  const apellido = partes.length > 2 ? partes.slice(-2).join(" ") : partes.slice(1).join(" ");
  const distincion = d.lugar ? `N.º ${d.lugar} · TOP ${d.lugar <= 25 ? 25 : "general"}` : d.posicion;

  async function descargar() {
    const nodo = volteada ? reverso.current : frente.current;
    if (!nodo) return;
    // El reverso está girado 180° para la animación: en la imagen se quita el giro.
    const url = await toPng(nodo, { pixelRatio: 2, cacheBust: true, style: { transform: "none" } });
    const a = document.createElement("a");
    a.href = url;
    a.download = `40yrd-talent-card-${d.nombre.toLowerCase().replace(/\s+/g, "-")}${volteada ? "-reverso" : ""}.png`;
    a.click();
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <p className="titulo mb-2 text-center text-sm uppercase tracking-[0.25em] text-marca">Talent Card</p>
      <div ref={caja} onPointerMove={mover} onPointerLeave={soltar} className={`carta ${volteada ? "volteada" : ""} ${holo ? "carta-holo" : ""}`}>
        <div className="carta-int aspect-[5/7]">
          {/* Frente */}
          <div ref={frente} className="carta-cara cancha absolute inset-0 overflow-hidden rounded-2xl border border-borde">
            {d.foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={d.foto} alt="" className="absolute inset-0 h-full w-full object-cover object-top opacity-90" crossOrigin="anonymous" />
            ) : (
              <div className="titulo absolute inset-0 flex items-center justify-center text-[9rem] text-borde">{d.posicion.replace("OL_", "OL")}</div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-fondo via-fondo/30 to-transparent" />
            <div className="absolute left-4 top-4"><Logo /></div>
            {holo && (
              <>
                <div className="holo-marco holo-arco" aria-hidden />
                <div className="holo-arco absolute right-4 top-36 flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-white/70 text-fondo shadow-lg">
                  <span className="titulo text-[9px] leading-none tracking-widest">TOP</span>
                  <span className="titulo text-xl leading-none">25</span>
                </div>
              </>
            )}
            <div className="absolute right-4 top-14 rounded-xl border border-marca/60 bg-fondo/80 px-3 py-2 text-center">
              <p className="num titulo text-3xl text-marca">{d.puntuacion.toFixed(1)}</p>
              <Estrellas n={d.estrellas} tam="text-xs" />
            </div>
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="titulo text-lg leading-none text-suave" style={{ fontStretch: "condensed" }}>{nombre}</p>
              <p className="titulo flex items-center gap-2 text-4xl leading-none">{apellido || nombre}</p>
              <p className="mt-3 flex items-baseline gap-2">
                <span className="titulo text-2xl leading-none text-marca">{d.posicion.replace("OL_", "OL ")}</span>
                {d.equipo && <span className={`titulo min-w-0 truncate leading-none text-texto/90 ${tamEquipo(d.equipo)}`}>{d.equipo}</span>}
              </p>
            </div>
          </div>
          {/* Reverso */}
          <div ref={reverso} className="carta-cara carta-reverso cancha overflow-hidden rounded-2xl border border-borde p-5">
            <div className="flex items-start justify-between">
              <div><p className="titulo text-lg leading-tight">{d.nombre}</p><p className="text-xs text-marca">{distincion}</p></div>
              <div className="text-right"><p className="num titulo text-2xl text-marca">{d.puntuacion.toFixed(1)}</p><Estrellas n={d.estrellas} tam="text-xs" /></div>
            </div>
            <div className="mt-4 grid grid-cols-5 gap-1 text-center">
              {d.medidas.map((m) => (
                <div key={m.etiqueta} className="rounded-md bg-tarjeta px-1 py-1.5"><p className="text-[9px] uppercase text-suave">{m.etiqueta}</p><p className="num text-[11px] font-semibold">{m.valor}</p></div>
              ))}
            </div>
            <div className="mt-3 flex flex-col gap-1">
              {d.pruebas.map((p) => (
                <div key={p.nombre} className="flex items-center justify-between rounded-md bg-tarjeta px-2 py-1.5 text-xs">
                  <span>{p.nombre}</span>
                  <span className="flex items-center gap-2"><span className="num font-semibold">{p.valor}</span><NivelPill nivel={p.nivel} porcentaje={p.porcentaje} /></span>
                </div>
              ))}
            </div>
            <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 border-t border-borde pt-3">
              <div className="min-w-0">
                {/* Insignias del atleta en lugar del logo (Checo 2026-12-11): doradas las que tiene, apagadas las que faltan. */}
                {(d.insignias?.length ?? 0) > 0 && (() => {
                  const por = new Map(d.insignias!.map((i) => [i.prueba_codigo, i]));
                  const n = ORDEN_INSIGNIAS.filter((c) => por.has(c)).length;
                  return (
                    <div className="flex items-center gap-[3px]">
                      {ORDEN_INSIGNIAS.map((c) => <InsigniaPrueba key={c} codigo={c} ganada={por.get(c)} tam={21} />)}
                      {n === 5
                        ? <><span className="mx-1 h-5 w-px" style={{ background: "rgb(245 197 66 / .4)" }} /><GoldStandard tam={26} /></>
                        : <span className="ml-1 text-[10px] text-suave">{n}/5</span>}
                    </div>
                  );
                })()}
                <p className="titulo mt-1.5 text-sm uppercase leading-tight text-marca">Combine {d.ciudad} {d.anio}</p>
                {d.logro && (
                  <p className="mt-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase">
                    <span className="holo-arco titulo rounded px-1.5 py-0.5 text-[9px] text-fondo">TOP 25</span>
                    <span className="truncate text-suave">N.º {d.logro.lugar} · {d.logro.combine}</span>
                  </p>
                )}
                <p className="truncate text-[10px] text-suave">{[d.liga, d.categoria, d.lugar ? `Lugar ${d.lugar} general` : null].filter(Boolean).join(" · ")}</p>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {qr && <img src={qr} alt="Código QR al perfil del atleta" className="h-16 w-16 shrink-0 rounded-md" />}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex justify-center gap-2">
        <button className="btn btn-sec" onClick={() => setVolteada((v) => !v)}>↻ Voltear</button>
        <button className="btn btn-sec" onClick={descargar}>Descargar Talent Card</button>
      </div>
    </div>
  );
}
