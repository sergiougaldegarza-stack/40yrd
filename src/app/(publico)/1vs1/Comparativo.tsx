"use client";
import { useRef } from "react";
import { toPng } from "html-to-image";
import { Download, FileDown, Trophy } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Estrellas, Medalla } from "@/components/ui";

export const COLOR_A = "#00c795";
export const COLOR_B = "#f5c542";
const AREAS = ["Velocidad", "Agilidad", "Fuerza", "Potencia"] as const;
const COLOR_AREA: Record<string, string> = { Velocidad: "#38bdf8", Agilidad: "#a78bfa", Fuerza: "#fb923c", Potencia: "#f472b6" };

export interface Lado {
  id: string; nombre: string; foto: string | null; posicion: string; equipo: string | null; liga: string | null;
  anio: number; lugar?: number; puntuacion: number | null; estrellas: number | null; combine: string | null;
  areas: Record<string, number | null>;
}
export interface Renglon {
  etiqueta: string; area?: string; a: string; b: string;
  /** null = no se decide ganador (medidas) */
  gana: "a" | "b" | "empate" | null;
}

function Foto({ l, color }: { l: Lado; color: string }) {
  const ini = l.nombre.split(/\s+/).map((p) => p[0]).slice(0, 2).join("");
  return (
    <span className="relative block aspect-square w-24 overflow-hidden rounded-2xl border-2 md:w-36" style={{ borderColor: color, boxShadow: `0 0 30px -8px ${color}` }}>
      {l.foto
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={l.foto} alt="" crossOrigin="anonymous" className="h-full w-full object-cover object-top" />
        : <span className="titulo flex h-full w-full items-center justify-center bg-borde text-3xl" style={{ color }}>{ini}</span>}
    </span>
  );
}

function Encabezado({ l, color, lado }: { l: Lado; color: string; lado: "a" | "b" }) {
  return (
    <div className={`flex flex-col gap-2 ${lado === "a" ? "items-start text-left" : "items-end text-right"}`}>
      <Foto l={l} color={color} />
      <span className="-skew-x-12 rounded px-2 py-0.5 text-xs font-extrabold text-fondo" style={{ background: color }}><span className="inline-block skew-x-12">{l.posicion.replace("OL_", "OL ")}</span></span>
      <div className={`flex items-center gap-2 ${lado === "b" ? "flex-row-reverse" : ""}`}>
        {l.lugar && l.lugar <= 25 && <span title={`Lugar ${l.lugar} del TOP 25`}><Medalla lugar={l.lugar} /></span>}
        <p className="titulo text-lg italic leading-none md:text-2xl" style={{ fontWeight: 800 }}>{l.nombre}</p>
      </div>
      {l.lugar && l.lugar <= 25 && (() => {
        // Pastilla del color de la medalla (oro, plata, bronce; turquesa del 4 al 25), sin competir con el nombre.
        const c = l.lugar === 1 ? "var(--color-oro)" : l.lugar === 2 ? "var(--color-plata)" : l.lugar === 3 ? "var(--color-bronce)" : "var(--color-marca)";
        return (
          <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-widest"
            style={{ color: c, borderColor: c, background: `color-mix(in srgb, ${c} 15%, transparent)` }}>
            <Trophy size={11} aria-hidden />Lugar {l.lugar} · TOP 25
          </span>
        );
      })()}
      <p className="text-xs font-bold uppercase text-texto">{[l.equipo, l.liga, `Nac. ${l.anio}`].filter(Boolean).join(" · ")}</p>
    </div>
  );
}

function Valor({ texto, gana, color, lado }: { texto: string; gana: boolean; color: string; lado: "a" | "b" }) {
  return (
    <span className={`flex ${lado === "a" ? "justify-start" : "justify-end"}`}>
      <span className={`num puntos -skew-x-12 rounded px-2.5 py-1 text-lg md:text-2xl ${gana ? "text-fondo" : "text-texto"}`}
        style={gana ? { background: color, boxShadow: `0 4px 16px -6px ${color}` } : undefined}>
        <span className="inline-block skew-x-12">{texto}</span>
      </span>
    </span>
  );
}

function RadarDuo({ a, b }: { a: Lado; b: Lado }) {
  const c = 120, R = 82;
  const pt = (i: number, v: number) => { const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 4; return [c + Math.cos(ang) * R * (v / 100), c + Math.sin(ang) * R * (v / 100)]; };
  const poly = (f: (i: number) => number) => AREAS.map((_, i) => pt(i, f(i)).join(",")).join(" ");
  return (
    <svg viewBox="-30 0 300 240" className="mx-auto w-full max-w-80" role="img" aria-label="Puntuación por área de los dos atletas">
      {[25, 50, 75, 100].map((n) => <polygon key={n} points={poly(() => n)} fill="none" stroke="#334155" strokeWidth="1" />)}
      <polygon points={poly((i) => a.areas[AREAS[i]] ?? 0)} fill={`${COLOR_A}33`} stroke={COLOR_A} strokeWidth="2" />
      <polygon points={poly((i) => b.areas[AREAS[i]] ?? 0)} fill={`${COLOR_B}33`} stroke={COLOR_B} strokeWidth="2" />
      {AREAS.map((ar, i) => { const [x, y] = pt(i, 127); return <text key={ar} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="11" fontWeight="700" fill={COLOR_AREA[ar]}>{ar}</text>; })}
    </svg>
  );
}

/** 1 vs 1 al estilo de los gráficos de comparación de TV (Checo 2026-12-10). */
export function Comparativo({ a, b, medidas, pruebas, total, aviso }: {
  a: Lado; b: Lado; medidas: Renglon[]; pruebas: Renglon[]; total: Renglon; aviso: string | null;
}) {
  const caja = useRef<HTMLDivElement>(null);
  // Solo las 7 pruebas del Combine; la puntuación total tiene su propio renglón (Checo 2026-12-10).
  const todas = pruebas;
  const ganaA = todas.filter((r) => r.gana === "a").length;
  const ganaB = todas.filter((r) => r.gana === "b").length;

  const archivo = `40yrd-1vs1-${a.nombre}-vs-${b.nombre}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");
  const imagen = () => toPng(caja.current!, { pixelRatio: 2, cacheBust: true, backgroundColor: "#0f172a" });

  async function descargar() {
    if (!caja.current) return;
    const enlace = document.createElement("a");
    enlace.href = await imagen();
    enlace.download = `${archivo}.png`;
    enlace.click();
  }

  /** PDF tamaño carta con la tabla comparativa centrada (Checo 2026-12-10). */
  async function descargarPdf() {
    if (!caja.current) return;
    const [{ jsPDF }, url] = await Promise.all([import("jspdf"), imagen()]);
    const { width, height } = caja.current.getBoundingClientRect();
    const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "letter" });
    const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), m = 24;
    pdf.setFillColor(15, 23, 42);
    pdf.rect(0, 0, pw, ph, "F");
    const k = Math.min((pw - 2 * m) / width, (ph - 2 * m) / height);
    const w = width * k, h = height * k;
    pdf.addImage(url, "PNG", (pw - w) / 2, (ph - h) / 2, w, h);
    pdf.setProperties({ title: `1 vs 1 · ${a.nombre} vs ${b.nombre} · 40 YRD` });
    pdf.save(`${archivo}.pdf`);
  }


  const fila = (r: Renglon) => (
    <div key={r.etiqueta} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-borde/60 py-2 md:gap-4">
      <Valor texto={r.a} gana={r.gana === "a"} color={COLOR_A} lado="a" />
      <span className="w-28 text-center text-[11px] font-bold uppercase tracking-wider md:w-40 md:text-xs" style={{ color: r.area ? COLOR_AREA[r.area] : "var(--color-suave)" }}>{r.etiqueta}</span>
      <Valor texto={r.b} gana={r.gana === "b"} color={COLOR_B} lado="b" />
    </div>
  );

  return (
    <>
      <div ref={caja} className="portada relative overflow-hidden rounded-2xl border border-borde p-4 md:p-8">
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3" style={{ background: `linear-gradient(90deg, ${COLOR_A}26, transparent)` }} />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/3" style={{ background: `linear-gradient(270deg, ${COLOR_B}26, transparent)` }} />
        <div className="relative">
          <div className="mb-4 flex items-center justify-between"><Logo /><span className="text-[11px] font-bold uppercase tracking-[0.25em] text-suave">Comparativo</span></div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 md:gap-6">
            <Encabezado l={a} color={COLOR_A} lado="a" />
            <div className="flex flex-col items-center pt-6 md:pt-10">
              <span className="titulo text-4xl italic md:text-6xl" style={{ fontWeight: 800 }}>VS</span>
              <span className="mt-3 flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-suave"><Trophy size={12} className="text-[var(--color-oro)]" aria-hidden />Pruebas ganadas</span>
              <span className="mt-1.5 flex gap-1" role="img" aria-label={`${a.nombre} gana ${ganaA}, ${b.nombre} gana ${ganaB}, de ${todas.length}`}>
                {todas.map((r) => (
                  <span key={r.etiqueta} title={r.etiqueta} className="h-4 w-2 -skew-x-12 rounded-sm md:h-5 md:w-2.5"
                    style={{ background: r.gana === "a" ? COLOR_A : r.gana === "b" ? COLOR_B : "var(--color-borde)" }} />
                ))}
              </span>
            </div>
            <Encabezado l={b} color={COLOR_B} lado="b" />
          </div>

          <p className="mt-6 mb-1 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-suave">Medidas</p>
          {medidas.map(fila)}
          <p className="mt-6 mb-1 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-suave">Combine</p>
          {pruebas.map(fila)}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t-2 border-borde py-3 md:gap-4">
            <span className="flex flex-col items-start gap-1"><Valor texto={total.a} gana={total.gana === "a"} color={COLOR_A} lado="a" /><Estrellas n={a.estrellas} tam="text-sm" /></span>
            <span className="w-28 text-center text-xs font-extrabold uppercase tracking-wider text-texto md:w-40">Puntuación</span>
            <span className="flex flex-col items-end gap-1"><Valor texto={total.b} gana={total.gana === "b"} color={COLOR_B} lado="b" /><Estrellas n={b.estrellas} tam="text-sm" /></span>
          </div>

          <p className="mt-6 mb-1 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-suave">Por área</p>
          <RadarDuo a={a} b={b} />
          <p className="flex justify-center gap-4 text-xs"><span style={{ color: COLOR_A }}>■ {a.nombre}</span><span style={{ color: COLOR_B }}>■ {b.nombre}</span></p>
          <p className="mt-4 text-center text-[10px] text-suave">{[...new Set([a.combine, b.combine].filter(Boolean))].join(" · ")} · 40yrd.mx</p>
        </div>
      </div>
      {aviso && <p className="mt-3 text-center text-xs text-suave">{aviso}</p>}
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={descargar} className="btn btn-sec"><Download size={16} aria-hidden />Descargar imagen</button>
        <button type="button" onClick={descargarPdf} className="btn btn-sec"><FileDown size={16} aria-hidden />Descargar PDF</button>
      </div>
    </>
  );
}
