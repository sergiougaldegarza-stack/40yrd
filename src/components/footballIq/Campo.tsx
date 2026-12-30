import type { Diagrama } from "@/lib/footballIq/formaciones";

/**
 * Campo de Football IQ (estilo de la maqueta aprobada): pasto verde, línea de golpeo azul,
 * ofensiva turquesa abajo y defensa navy arriba. Molde para formaciones, rutas, coberturas y jugadas.
 */
const C = { t1: "#0d5139", t2: "#0b4733", linea: "rgba(255,255,255,.55)", golpeo: "#38bdf8", aqua: "#00c795", navy: "#0f172a", oro: "#ffd84a" };

export function Campo({ d, zoom: z = false }: { d: Diagrama; zoom?: boolean }) {
  const zoom = z || !!d.zoom;
  const ancho = zoom ? 12.5 : 21.5;
  const arriba = d.gaps ? -4.2 : Math.min(-2.6, ...d.jugadores.map((j) => j.y - 2), ...(d.trazos ?? []).flatMap((t) => t.p.map((q) => q[1] - 1.5))), abajo = Math.max(...d.jugadores.map((j) => j.y)) + 2.2;
  const vb = `${-ancho} ${arriba} ${ancho * 2} ${abajo - arriba}`;
  const r = zoom ? 1.05 : 1.35;
  // Gaps: entre cada par de bloqueadores y por fuera del TE, de los dos lados.
  const S = 2.7;
  const id = d.nombre.replace(/[^a-z0-9]/gi, "");
  const gaps = d.gaps ? [["A", 0.5], ["B", 1.5], ["C", 2.5], ["D", 3.6]].flatMap(([g, k]) => [{ g: g as string, x: (k as number) * S }, { g: g as string, x: -(k as number) * S }]) : [];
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
        <marker id={`b-${id}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M5 0v10" stroke="#fff" strokeWidth="2.4" /></marker>
      </defs>
      {(d.trazos ?? []).map((t, i) => (
        <polyline key={i} points={t.p.map((q) => q.join(",")).join(" ")} fill="none" strokeLinejoin="round" strokeLinecap="round"
          stroke={t.tipo === "carrera" || t.tipo === "opcion" ? C.oro : "#fff"} strokeWidth={t.tipo === "bloqueo" ? 0.3 : 0.34}
          strokeDasharray={t.tipo === "opcion" ? "0.9 0.6" : undefined}
          markerEnd={`url(#${t.tipo === "bloqueo" ? "b" : t.tipo === "pase" ? "f" : "fo"}-${id})`} />
      ))}
      {gaps.map(({ g, x }, i) => {
        const apagado = d.resaltaGap && d.resaltaGap !== g;
        const grande = d.resaltaGap === g;
        return (
        <g key={i} opacity={apagado ? 0.25 : 1}>
          {grande && <rect x={x - 0.9} y={-1.2} width={1.8} height={2.4} rx={0.5} fill={C.oro} opacity={0.35} />}
          <line x1={x} x2={x} y1={-0.6} y2={-2.4} stroke={C.oro} strokeWidth={0.22} strokeDasharray="0.5 0.4" />
          <circle cx={x} cy={-3.1} r={grande ? 1.15 : 0.95} fill={C.oro} />
          <text x={x} y={-3.1} textAnchor="middle" dominantBaseline="central" fontSize={1.2} fontWeight={900} fill={C.navy}>{g}</text>
        </g>
        );
      })}
      {d.jugadores.map((j, i) => {
        const def = j.tipo === "de";
        const fill = def ? C.navy : C.aqua, txt = def ? "#fff" : C.navy;
        const fs = j.t.length > 2 ? r * 0.82 : r * 1.0;
        return (
          <g key={i} opacity={d.foco && !d.foco.includes(j.t) ? 0.3 : 1}>
            {d.foco?.includes(j.t) && <circle cx={j.x} cy={j.y} r={r + 0.75} fill="none" stroke="#fff" strokeWidth={0.3} strokeDasharray="0.6 0.4" />}
            <ellipse cx={j.x + 0.15} cy={j.y + 0.3} rx={r} ry={r * 0.8} fill="rgba(0,0,0,.3)" />
            {j.lee && <circle cx={j.x} cy={j.y} r={r + 0.7} fill="none" stroke={C.oro} strokeWidth={0.35} />}
            {j.tipo === "ol"
              ? <rect x={j.x - r * 0.92} y={j.y - r * 0.92} width={r * 1.84} height={r * 1.84} rx={0.35} fill={fill} stroke="#fff" strokeWidth={0.15} />
              : <circle cx={j.x} cy={j.y} r={r} fill={fill} stroke="#fff" strokeWidth={0.15} />}
            <text x={j.x} y={j.y} textAnchor="middle" dominantBaseline="central" fontSize={fs} fontWeight={800} fill={txt}>{j.t}</text>
            {j.balon && <ellipse cx={j.x} cy={j.y - r - 0.55} rx={0.6} ry={0.38} fill="#b4531a" stroke="#fff" strokeWidth={0.1} />}
          </g>
        );
      })}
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
