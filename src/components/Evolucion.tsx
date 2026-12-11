"use client";
import { useEffect, useRef, useState } from "react";

export interface PuntoEvolucion { fecha: string; etiquetaFecha: string; combine: string; valor: number; texto: string; casco: boolean }
export interface SerieEvolucion {
  codigo: string; nombre: string; color: string; tiempo: boolean;
  estandar: number | null; estandarTexto: string | null; puntos: PuntoEvolucion[];
}

const H = 230, M = { l: 16, r: 16, t: 34, b: 42 };

/** Gráfica de evolución por prueba (Checo 2026-12-11): una marca por Combine; más arriba = mejor. */
export function Evolucion({ series }: { series: SerieEvolucion[] }) {
  const [sel, setSel] = useState(series[0]?.codigo);
  const [hover, setHover] = useState<number | null>(null);
  // El ancho del dibujo sigue al de la tarjeta para que los textos no se encojan en celular.
  const caja = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const s = series.find((x) => x.codigo === sel) ?? series[0];
  if (!s) return null;

  const vals = s.puntos.map((p) => p.valor).concat(s.estandar != null ? [s.estandar] : []);
  let min = Math.min(...vals), max = Math.max(...vals);
  const pad = (max - min || Math.abs(max) * 0.1 || 1) * 0.18;
  min -= pad; max += pad;
  const n = s.puntos.length;
  const x = (i: number) => (n === 1 ? (M.l + W - M.r) / 2 : M.l + 44 + (i * (W - M.l - M.r - 88)) / (n - 1));
  // En pruebas de tiempo, menos es mejor: se invierte el eje para que "arriba" siempre sea mejor.
  const y = (v: number) => {
    const f = (v - min) / (max - min);
    return M.t + (s.tiempo ? f : 1 - f) * (H - M.t - M.b);
  };
  const linea = s.puntos.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.valor)}`).join(" ");

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Prueba">
        {series.map((z) => (
          <button key={z.codigo} type="button" role="tab" aria-selected={z.codigo === s.codigo}
            onClick={() => { setSel(z.codigo); setHover(null); }}
            className="rounded-full border px-3 py-1 text-xs font-bold transition-colors"
            style={z.codigo === s.codigo ? { background: z.color, borderColor: z.color, color: "#0f172a" } : { borderColor: "var(--color-borde)", color: "var(--color-suave)" }}>
            {z.nombre}
          </button>
        ))}
      </div>
      <div className="relative" ref={caja}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Evolución de ${s.nombre}`} onMouseLeave={() => setHover(null)}>
          {s.estandar != null && (
            <g>
              <line x1={M.l} x2={W - M.r} y1={y(s.estandar)} y2={y(s.estandar)} stroke="#475569" strokeWidth="1.5" strokeDasharray="5 5" />
              <text x={W - M.r} y={y(s.estandar) - 6} textAnchor="end" fontSize="11" fill="#94a3b8">Estándar {s.estandarTexto}</text>
            </g>
          )}
          <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} stroke="#334155" strokeWidth="1" />
          {n > 1 && <path d={linea} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
          {s.puntos.map((p, i) => (
            <g key={p.fecha + i}>
              {p.casco ? (
                <g transform={`translate(${x(i) - 11},${y(p.valor) - 11})`}>
                  <circle cx="11" cy="11" r="11" fill="url(#oro)" stroke="#0f172a" strokeWidth="2" />
                  <g transform="translate(4.5,4.5) scale(0.54)" fill="none" stroke="#3b2a05" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 13a3 3 0 0 1 3-3h6.577c.632 0 1.107-.582.906-1.181A10 10 0 1 0 4.797 18.936 3.63 3.63 0 0 0 11 16.368z" />
                    <path d="M11 14h9a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2 5 5 0 0 1-5-5v-3" /><path d="M22 18H10.7" />
                  </g>
                </g>
              ) : (
                <circle cx={x(i)} cy={y(p.valor)} r="6" fill={s.color} stroke="#0f172a" strokeWidth="2" />
              )}
              <text x={x(i)} y={y(p.valor) - 16} textAnchor="middle" fontSize="13" fontWeight="800" fontStyle="italic" fill="#f8fafc">{p.texto}</text>
              <text x={x(i)} y={H - M.b + 18} textAnchor="middle" fontSize="11" fill="#94a3b8">{p.etiquetaFecha}</text>
              {/* Zona de hover más grande que la marca */}
              <rect x={x(i) - 30} y={M.t - 20} width="60" height={H - M.t - M.b + 30} fill="transparent" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${p.combine}: ${p.texto}`} />
            </g>
          ))}
          <defs>
            <radialGradient id="oro" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#fff3c4" /><stop offset=".45" stopColor="#f5c542" /><stop offset="1" stopColor="#a16207" /></radialGradient>
          </defs>
        </svg>
        {hover != null && s.puntos[hover] && (
          <div className="pointer-events-none absolute top-0 rounded-lg border border-borde bg-fondo px-3 py-2 text-xs shadow-lg"
            style={{ left: `${(x(hover) / W) * 100}%`, transform: "translateX(-50%)" }}>
            <p className="font-bold">{s.puntos[hover].combine}</p>
            <p className="text-suave">{s.puntos[hover].etiquetaFecha}</p>
            <p className="num mt-0.5 font-bold">{s.puntos[hover].texto}{s.puntos[hover].casco && <span className="ml-1" style={{ color: "#f5c542" }}>· Casco Dorado</span>}</p>
          </div>
        )}
      </div>
      <p className="mt-1 text-[11px] text-suave">Más arriba = mejor marca{s.tiempo ? " (en tiempos, menos segundos)" : ""}. El casco dorado marca cada nuevo récord personal.</p>
    </div>
  );
}
