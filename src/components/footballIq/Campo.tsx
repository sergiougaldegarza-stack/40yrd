import { esCampo, type Blanco, type Dibujo, type VistaCampo } from "@/lib/footballIq/dibujosInfantil";
import type { Diagrama } from "@/lib/footballIq/formaciones";

/**
 * Campo de Football IQ (estilo de la maqueta aprobada): pasto verde, línea de golpeo azul,
 * ofensiva turquesa abajo y defensa navy arriba. Molde para formaciones, rutas, coberturas y jugadas.
 */
const ROJO = "#fb7185";
const C = { t1: "#0d5139", t2: "#0b4733", linea: "rgba(255,255,255,.55)", golpeo: "#38bdf8", aqua: "#00c795", navy: "#0f172a", oro: "#ffd84a" };

/** pista: tras dos toques que no cuentan, se iluminan todas las partes que sí cuentan (sin decir cuál es la buena). */
export function Campo({ d, zoom: z = false, onToca, pista }: { d: Diagrama; zoom?: boolean; onToca?: (b: Blanco) => void; pista?: (b: Blanco) => boolean }) {
  const clic = onToca ? { cursor: "pointer" } : undefined;
  /** Ruta que sale de este jugador; si de él salen varias, tocarlo no decide. */
  const rutaDe = (j: { x: number; y: number }) => {
    const ks = (d.trazos ?? []).map((t, k) => (Math.hypot(t.p[0][0] - j.x, t.p[0][1] - j.y) < 0.8 ? k : -1)).filter((k) => k >= 0);
    return ks.length === 1 ? ks[0] : undefined;
  };
  const zoom = z || !!d.zoom;
  const ancho = zoom ? 12.5 : 21.5;
  const conDefensa = d.jugadores.some((j) => j.tipo === "de" && j.y > -4);
  const gapY = conDefensa ? -4.3 : -3.1, gapR = conDefensa ? 0.8 : 0.95;
  const arriba = Math.min(d.gaps ? gapY - 1.2 : -2.6, ...d.jugadores.map((j) => j.y - 2), ...(d.trazos ?? []).flatMap((t) => t.p.map((q) => q[1] - (t.etiqueta ? 3 : 1.5))),
    ...(d.marcas ?? []).map((m) => m.y - 1.5), ...(d.zonas ?? []).map((z) => z.y - 0.5)), abajo = Math.max(...d.jugadores.map((j) => j.y)) + 2.2;
  const vb = `${-ancho} ${arriba} ${ancho * 2} ${abajo - arriba}`;
  const r = zoom ? 1.05 : 1.35;
  // Gaps: entre cada par de bloqueadores y por fuera del TE, de los dos lados.
  const S = 2.7;
  const id = d.nombre.replace(/[^a-z0-9]/gi, "");
  const gaps = d.gaps ? [["A", 0.5], ["B", 1.5], ["C", 2.5], ["D", 3.6]].flatMap(([g, k]) => [1, -1].filter((l) => !d.gapsLado || l === d.gapsLado).map((l) => ({ g: g as string, x: l * (k as number) * S }))) : [];
  const resaltados = d.resaltaGaps ?? (d.resaltaGap ? [d.resaltaGap] : null);
  return (
    <svg viewBox={vb} className="block w-full rounded-lg" role="img" aria-label={`Diagrama: ${d.nombre}`}>
      <rect x={-ancho} y={arriba} width={ancho * 2} height={abajo - arriba} fill={C.t2} />
      {/* franjas de 5 yardas */}
      {[-10, -5, 0, 5, 10, 15].map((y, i) => <rect key={y} x={-ancho} y={y - 2.5} width={ancho * 2} height={2.5} fill={i % 2 ? C.t1 : C.t2} />)}
      {[-15, -10, -5, 5, 10, 15].filter((x) => Math.abs(x) < ancho).map((x) => (
        <g key={x}>{[-2, 0, 2, 4, 6, 8].map((y) => <line key={y} x1={x} x2={x} y1={y} y2={y + 0.5} stroke={C.linea} strokeWidth={0.18} />)}</g>
      ))}
      <line x1={-ancho} x2={ancho} y1={-1.5} y2={-1.5} stroke={C.golpeo} strokeWidth={0.28} />
      <defs>
        <marker id={`f-${id}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#fff" /></marker>
        <marker id={`fo-${id}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill={C.oro} /></marker>
        <marker id={`fr-${id}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill={ROJO} /></marker>
        <marker id={`b-${id}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M5 0v10" stroke="#fff" strokeWidth="2.4" /></marker>
      </defs>
      {(d.zonas ?? []).map((z, i) => <rect key={`z${i}`} x={z.x} y={z.y} width={z.w} height={z.h} rx={0.8} fill={z.color ?? C.oro} opacity={0.22} />)}
      {(d.trazos ?? []).map((t, i) => (
        <polyline key={i} points={t.p.map((q) => q.join(",")).join(" ")} fill="none" strokeLinejoin="round" strokeLinecap="round"
          stroke={t.tipo === "carrera" || t.tipo === "opcion" || t.tipo === "balon" ? C.oro : t.tipo === "defensa" ? ROJO : "#fff"} strokeWidth={t.tipo === "bloqueo" ? 0.3 : 0.34}
          strokeDasharray={t.tipo === "opcion" || t.tipo === "defensa" || t.tipo === "balon" ? "0.9 0.6" : undefined}
          markerEnd={`url(#${t.tipo === "bloqueo" ? "b" : t.tipo === "pase" ? "f" : t.tipo === "defensa" ? "fr" : "fo"}-${id})`} />
      ))}
      {onToca && (d.trazos ?? []).map((t, i) => (
        <polyline key={`h${i}`} points={t.p.map((q) => q.join(",")).join(" ")} fill="none" stroke={pista?.({ tipo: "trazo", i }) ? "rgba(255,216,74,.35)" : "transparent"} strokeLinecap="round" strokeLinejoin="round" strokeWidth={3.6} style={clic} onClick={() => onToca({ tipo: "trazo", i })} />
      ))}
      {(d.trazos ?? []).filter((t) => t.etiqueta).map((t, i) => {
        const [x, y] = t.p[t.p.length - 1];
        return <text key={`e${i}`} x={x} y={y - 1.3} textAnchor="middle" fontSize={1.35} fontWeight={900} fill="#fff" stroke={C.t2} strokeWidth={0.35} paintOrder="stroke">{t.etiqueta}</text>;
      })}
      {gaps.map(({ g, x }, i) => {
        const k = g + (x > 0 ? "+" : "-");
        const grande = !!resaltados && (resaltados.includes(g) || resaltados.includes(k));
        const apagado = resaltados && !grande;
        if (d.gapsOcultos) return grande ? <rect key={i} x={x - 0.9} y={-1.4} width={1.8} height={2.8} rx={0.5} fill={C.oro} opacity={0.75} /> : null;
        return (
        <g key={i} opacity={apagado ? 0.25 : 1}>
          {grande && <rect x={x - 0.9} y={-1.2} width={1.8} height={2.4} rx={0.5} fill={C.oro} opacity={0.35} />}
          <line x1={x} x2={x} y1={-0.6} y2={gapY + gapR} stroke={C.oro} strokeWidth={0.22} strokeDasharray="0.5 0.4" />
          <circle cx={x} cy={gapY} r={grande ? gapR * 1.2 : gapR} fill={C.oro} />
          <text x={x} y={gapY} textAnchor="middle" dominantBaseline="central" fontSize={gapR * 1.25} fontWeight={900} fill={C.navy}>{g}</text>
        </g>
        );
      })}
      {d.jugadores.map((j, i) => {
        const def = j.tipo === "de";
        const fill = def ? C.navy : C.aqua, txt = def ? "#fff" : C.navy;
        const fs = j.t.length > 2 ? r * 0.82 : r * 1.0;
        return (
          <g key={i} opacity={(d.foco && !d.foco.includes(j.t)) || d.apaga?.includes(i) ? 0.3 : 1} onClick={onToca && (() => onToca({ tipo: "jugador", i, t: j.t, de: j.tipo === "de", trazo: rutaDe(j) }))} style={clic}>
            {d.foco?.includes(j.t) && <circle cx={j.x} cy={j.y} r={r + 0.75} fill="none" stroke="#fff" strokeWidth={0.3} strokeDasharray="0.6 0.4" />}
            <ellipse cx={j.x + 0.15} cy={j.y + 0.3} rx={r} ry={r * 0.8} fill="rgba(0,0,0,.3)" />
            {pista?.({ tipo: "jugador", i, t: j.t, de: j.tipo === "de", trazo: rutaDe(j) }) && <circle cx={j.x} cy={j.y} r={r + 0.6} fill="rgba(255,216,74,.25)" stroke={C.oro} strokeWidth={0.25} />}
            {j.lee && <circle cx={j.x} cy={j.y} r={r + 0.7} fill="none" stroke={C.oro} strokeWidth={0.35} />}
            {/* Checo: toda la ofensiva en círculos, también la línea (2026-12-30). */}
            {def ? <path d={`M${j.x} ${j.y - r * 1.15}L${j.x + r * 1.1} ${j.y + r * 0.75}L${j.x - r * 1.1} ${j.y + r * 0.75}Z`} fill={fill} stroke="#fff" strokeWidth={0.15} strokeLinejoin="round" />
              : <circle cx={j.x} cy={j.y} r={j.tipo === "ol" ? r * 0.93 : r} fill={fill} stroke="#fff" strokeWidth={0.15} />}
            {!d.sinLetras && <text x={j.x} y={j.y} textAnchor="middle" dominantBaseline="central" fontSize={fs} fontWeight={800} fill={txt} dy={def ? r * 0.12 : 0}>{j.t}</text>}
            {j.balon && <ellipse cx={j.x} cy={j.y - r - 0.55} rx={0.6} ry={0.38} fill="#b4531a" stroke="#fff" strokeWidth={0.1} />}
          </g>
        );
      })}
      {(d.marcas ?? []).map((m, i) => (
        <g key={`m${i}`} onClick={onToca && (() => onToca({ tipo: "marca", i }))} style={clic}>
          {onToca && <circle cx={m.x} cy={m.y} r={1.9} fill={pista?.({ tipo: "marca", i }) ? "rgba(255,216,74,.3)" : "transparent"} />}
          {m.texto === undefined ? <circle cx={m.x} cy={m.y} r={0.7} fill={C.oro} stroke="#fff" strokeWidth={0.15} />
            : <text x={m.x} y={m.y} textAnchor="middle" dominantBaseline="central" fontSize={1.6} fontWeight={900} fill={C.oro} stroke={C.navy} strokeWidth={0.4} paintOrder="stroke">{m.texto}</text>}
        </g>
      ))}
      {/* Huecos tocables, encima de los jugadores para que no estorben. */}
      {onToca && gaps.map(({ g, x }, i) => <rect key={`gh${i}`} x={x - 0.75} y={-1.6} width={1.5} height={3.2} rx={0.4} fill={pista?.({ tipo: "gap", k: g + (x > 0 ? "+" : "-") }) ? "rgba(255,216,74,.45)" : "transparent"} style={clic} onClick={() => onToca({ tipo: "gap", k: g + (x > 0 ? "+" : "-") })} />)}
    </svg>
  );
}

/** Tarjeta con nombre, diagrama y nota. */
export function TarjetaDiagrama({ d, zoom }: { d: Diagrama; zoom?: boolean }) {
  return (
    <figure className="overflow-hidden rounded-xl border border-borde bg-[#0b1222]">
      <figcaption className="flex items-baseline justify-between gap-2 px-3 pt-2.5"><b className="text-sm">{d.nombre}</b><span className="text-[11px] text-suave">{d.nivel}</span></figcaption>
      <div className="px-2 py-2"><Campo d={d} zoom={zoom} /></div>
      {d.clave && <p className="mx-3 mb-2 rounded-lg border border-oro/50 bg-oro/10 px-2.5 py-1.5 text-xs font-semibold text-oro">◎ {d.clave}</p>}
      <p className="px-3 pb-3 text-xs text-suave">{d.nota}</p>
    </figure>
  );
}

/** Campo completo visto desde arriba: 100 yardas y las dos zonas de anotación (x de -10 a 110). */
export function CampoCompleto({ v, onToca, pista }: { v: VistaCampo; onToca?: (b: Blanco) => void; pista?: boolean }) {
  if (v.acerca && (v.tramo || v.gol)) return <TramoYardas v={v} />;
  const Y = 30, x0 = -10, ancho = 120;
  const zona = (lado: "izq" | "der") => v.zonas === "ambas" || v.zonas === lado;
  return (
    <svg viewBox={`${x0} -6 ${ancho} ${Y + 10}`} className="block w-full rounded-lg" role="img" aria-label="Campo completo">
      <rect x={x0} y={-6} width={ancho} height={Y + 10} fill={C.t2} />
      {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 10} y={0} width={10} height={Y} fill={i % 2 ? C.t1 : C.t2} />)}
      <rect x={-10} y={0} width={10} height={Y} fill={zona("izq") ? C.oro : "#0b3d2c"} opacity={zona("izq") ? 0.55 : 1} />
      <rect x={100} y={0} width={10} height={Y} fill={zona("der") ? C.oro : "#0b3d2c"} opacity={zona("der") ? 0.55 : 1} />
      {Array.from({ length: 11 }, (_, i) => <line key={i} x1={i * 10} x2={i * 10} y1={0} y2={Y} stroke={C.linea} strokeWidth={0.35} />)}
      {[10, 20, 30, 40, 50, 40, 30, 20, 10].map((n, i) => <text key={i} x={(i + 1) * 10} y={Y - 3} textAnchor="middle" fontSize={3.2} fontWeight={800} fill="rgba(255,255,255,.6)">{n}</text>)}
      {v.yarda !== undefined && <rect x={v.yarda} y={0} width={1} height={Y} fill={C.oro} />}
      {v.sombra && <rect x={v.sombra[0]} y={0} width={v.sombra[1] - v.sombra[0]} height={Y} fill="#fb7185" opacity={0.35} />}
      {v.patada && <path d={`M${v.patada[0]} ${Y / 2} Q${(v.patada[0] + v.patada[1]) / 2} ${-14} ${v.patada[1]} ${Y / 2}`} fill="none" stroke={C.oro} strokeWidth={0.7} strokeDasharray="1.6 1" />}
      {v.patada && <path d={`M${v.patada[1]} ${Y / 2}l-2.4 -2.6 3.4 -.4z`} fill={C.oro} />}
      {v.tacleo !== undefined && <g><circle cx={v.tacleo} cy={Y / 2 + 4} r={2.2} fill={C.aqua} stroke="#fff" strokeWidth={0.3} /><path d={`M${v.tacleo + 2.4} ${Y / 2 + 1.2}l2.6 4.4h-5.2z`} fill={C.navy} stroke="#fff" strokeWidth={0.3} /></g>}
      {v.tramo && <rect x={v.tramo[0]} y={0} width={v.tramo[1] - v.tramo[0]} height={Y} fill="#38bdf8" opacity={0.3} />}
      {v.tramo && <line x1={v.tramo[1]} x2={v.tramo[1]} y1={-1} y2={Y + 1} stroke={C.oro} strokeWidth={0.7} />}
      {v.recorrido && <line x1={v.recorrido[0]} x2={v.recorrido[1]} y1={Y / 2} y2={Y / 2} stroke={C.oro} strokeWidth={0.8} strokeDasharray="2 1.2" />}
      {v.balon !== undefined && <ellipse cx={v.balon} cy={Y / 2} rx={1.9} ry={1.2} fill="#b4531a" stroke="#fff" strokeWidth={0.3} />}
      {v.flecha && (
        <g>
          <line x1={v.flecha === "der" ? 35 : 65} x2={v.flecha === "der" ? 70 : 30} y1={Y / 2} y2={Y / 2} stroke={C.aqua} strokeWidth={1.4} />
          <path d={v.flecha === "der" ? "M74 15 68 11v8z" : "M26 15 32 11v8z"} fill={C.aqua} />
          {[0, 1, 2].map((k) => <circle key={k} cx={(v.flecha === "der" ? 32 : 68) + (k - 1) * 0.1} cy={8 + k * 7} r={1.6} fill={C.aqua} stroke="#fff" strokeWidth={0.25} />)}
        </g>
      )}
      {v.downs && [1, 2, 3, 4].map((n) => (
        <g key={n}><circle cx={35 + n * 7} cy={-2.5} r={2.4} fill={C.oro} /><text x={35 + n * 7} y={-2.5} textAnchor="middle" dominantBaseline="central" fontSize={2.8} fontWeight={900} fill={C.navy}>{n}</text></g>
      ))}
      {v.texto && <text x={(v.tramo?.[0] ?? 30) - 1} y={-2.2} textAnchor="end" fontSize={3} fontWeight={900} fill="#fff">{v.texto}</text>}
      {v.tramo && !v.downs && <text x={v.tramo[1] + 1} y={-2.2} fontSize={2.6} fontWeight={800} fill={C.oro}>10 yardas</text>}
      {onToca && (["izq", "der"] as const).map((lado) => <rect key={lado} x={lado === "izq" ? x0 : 50} y={-6} width={60} height={Y + 10} fill="transparent" stroke={pista ? C.oro : "none"} strokeWidth={0.6} style={{ cursor: "pointer" }} onClick={() => onToca({ tipo: "campo", lado })} />)}
      {v.nuevo && <text x={(v.balon ?? 0) + 3} y={Y / 2 - 3} fontSize={2.8} fontWeight={900} fill="#fff">¡4 nuevas!</text>}
    </svg>
  );
}

/** Pinta cualquier dibujo del recorrido: campo completo, un diagrama o varios lado a lado. */
export function VerDibujo({ d, onToca, orden, nombres = true, pista }: { d: Dibujo; onToca?: (b: Blanco) => void; orden?: number[]; nombres?: boolean; pista?: (b: Blanco) => boolean }) {
  if (esCampo(d)) return <CampoCompleto v={d} onToca={onToca} pista={!!pista} />;
  if (Array.isArray(d)) return (
    <div className={`grid gap-1.5 grid-cols-1 ${d.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
      {(orden ?? d.map((_, i) => i)).map((i) => (
        <figure key={i} onClick={onToca && (() => onToca({ tipo: "dibujo", i }))} className={onToca ? `cursor-pointer rounded-lg ring-2 hover:ring-marca ${pista ? "ring-oro" : "ring-transparent"}` : undefined}>
          <Campo d={d[i]} />
          {(nombres || d[0].nombre === "Antes") && <figcaption className="mt-0.5 text-center text-xs font-bold">{d[i].nombre}</figcaption>}
        </figure>
      ))}
    </div>
  );
  if (d.marcador) return <div><Marcador m={d.marcador} /><Campo d={d} onToca={onToca} pista={pista} /></div>;
  return <Campo d={d} onToca={onToca} pista={pista} />;
}

/** Tablero del partido: tu equipo, el rival y el reloj del juego (corre o detenido). */
function Marcador({ m }: { m: NonNullable<Diagrama["marcador"]> }) {
  return (
    <div className="mb-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 rounded-lg bg-black/60 px-3 py-1.5 font-black text-white">
      <span className="whitespace-nowrap text-sm">TÚ <span className="text-lg text-marca">{m.tu}</span></span>
      <span className="rounded bg-[#111827] px-2 font-mono text-lg tabular-nums text-oro">{m.reloj}<span className="ml-1 text-xs">{m.corre === undefined ? "" : m.corre ? "▶" : "⏸"}</span></span>
      <span className="whitespace-nowrap text-sm">RIVAL <span className="text-lg">{m.rival}</span></span>
      {m.nota && <span className="basis-full text-center text-xs font-bold text-suave">{m.nota}</span>}
    </div>
  );
}

/** Acercamiento al tramo que importa: una marca por yarda (más larga cada 5), para contar sin adivinar. */
function TramoYardas({ v }: { v: VistaCampo }) {
  if (v.gol) return <TramoGol v={v} />;
  const [a, b] = v.tramo!;
  const x0 = a - 3, x1 = Math.max(b, v.balon ?? b) + 4, Y = 7;
  const yardas = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i);
  const num = (y: number) => (y <= 50 ? y : 100 - y);
  return (
    <svg viewBox={`${x0 - 0.5} -5 ${x1 - x0 + 1} ${Y + 9}`} className="block w-full rounded-lg" role="img" aria-label="Tramo de yardas">
      <rect x={x0 - 0.5} y={-5} width={x1 - x0 + 1} height={Y + 9} fill={C.t2} />
      <rect x={a} y={0} width={b - a} height={Y} fill="#38bdf8" opacity={0.22} />
      {yardas.map((y) => {
        const cinco = y % 5 === 0;
        return cinco
          ? <line key={y} x1={y} x2={y} y1={0} y2={Y} stroke={C.linea} strokeWidth={0.14} />
          : <g key={y}><line x1={y} x2={y} y1={0} y2={1.3} stroke={C.linea} strokeWidth={0.12} /><line x1={y} x2={y} y1={Y - 1.3} y2={Y} stroke={C.linea} strokeWidth={0.12} /></g>;
      })}
      {yardas.filter((y) => y % 10 === 0).map((y) => <text key={y} x={y + 0.25} y={Y - 1.8} fontSize={1.4} fontWeight={800} fill="rgba(255,255,255,.7)">{num(y)}</text>)}
      <line x1={b} x2={b} y1={-0.6} y2={Y + 0.6} stroke={C.oro} strokeWidth={0.3} />
      <text x={b} y={-1.3} textAnchor="middle" fontSize={1.1} fontWeight={900} fill={C.oro}>Primer down</text>
      <line x1={a} x2={a} y1={-0.6} y2={Y + 0.6} stroke="#38bdf8" strokeWidth={0.3} />
      <text x={a} y={-1.3} textAnchor="middle" fontSize={1.1} fontWeight={900} fill="#38bdf8">Inicio</text>
      <text x={(a + b) / 2} y={Y + 2.4} textAnchor="middle" fontSize={1.2} fontWeight={800} fill="#7dd3fc">10 yardas</text>
      {v.recorrido && <line x1={v.recorrido[0]} x2={v.recorrido[1]} y1={Y / 2} y2={Y / 2} stroke={C.oro} strokeWidth={0.25} strokeDasharray="0.6 0.4" />}
      {v.balon !== undefined && <ellipse cx={v.balon} cy={Y / 2} rx={0.75} ry={0.48} fill="#b4531a" stroke="#fff" strokeWidth={0.12} />}
      {v.texto && <text x={x0} y={-3.4} fontSize={1.3} fontWeight={900} fill="#fff">{v.texto}</text>}
      {v.nuevo && <text x={(v.balon ?? 0)} y={Y / 2 - 1.2} textAnchor="end" fontSize={1.1} fontWeight={900} fill="#fff">¡4 nuevas!</text>}
    </svg>
  );
}

/** Las últimas yardas antes de la zona de anotación, con una marca por yarda. */
function TramoGol({ v }: { v: VistaCampo }) {
  const x0 = Math.min(v.balon ?? 90, 90) - 2, x1 = 107, Y = 7;
  const yardas = Array.from({ length: 100 - x0 + 1 }, (_, i) => x0 + i);
  return (
    <svg viewBox={`${x0 - 0.5} -5 ${x1 - x0 + 1} ${Y + 9}`} className="block w-full rounded-lg" role="img" aria-label="Últimas yardas">
      <rect x={x0 - 0.5} y={-5} width={x1 - x0 + 1} height={Y + 9} fill={C.t2} />
      <rect x={100} y={0} width={x1 - 99.5} height={Y} fill={C.oro} opacity={0.5} />
      <text x={103.5} y={-2.6} textAnchor="middle" fontSize={1.1} fontWeight={900} fill={C.oro}>Zona de</text><text x={103.5} y={-1.2} textAnchor="middle" fontSize={1.1} fontWeight={900} fill={C.oro}>anotación</text>
      {yardas.map((y) => y % 5 === 0
        ? <line key={y} x1={y} x2={y} y1={0} y2={Y} stroke={C.linea} strokeWidth={0.14} />
        : <g key={y}><line x1={y} x2={y} y1={0} y2={1.3} stroke={C.linea} strokeWidth={0.12} /><line x1={y} x2={y} y1={Y - 1.3} y2={Y} stroke={C.linea} strokeWidth={0.12} /></g>)}
      {yardas.filter((y) => y % 10 === 0 && y < 100).map((y) => <text key={y} x={y + 0.25} y={Y - 1.8} fontSize={1.4} fontWeight={800} fill="rgba(255,255,255,.7)">{100 - y}</text>)}
      {v.balon !== undefined && <ellipse cx={v.balon} cy={Y / 2} rx={0.75} ry={0.48} fill="#b4531a" stroke="#fff" strokeWidth={0.12} />}
      {v.texto && <text x={x0} y={-3.4} fontSize={1.3} fontWeight={900} fill="#fff">{v.texto}</text>}
    </svg>
  );
}
