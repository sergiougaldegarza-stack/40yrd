import { Dumbbell } from "lucide-react";

/**
 * Club 225 (Checo 2026-12-11): distintivo permanente de quien levantó 225 lb en el Bench Press
 * de un Combine publicado. Va aparte de las estrellas, que dependen solo de la puntuación overall.
 */
const NARANJA = "radial-gradient(circle at 35% 30%, #ffedd5, #f97316 50%, #7c2d12)";

/** Sello redondo naranja (color de Fuerza) con "225". */
export function SelloClub225({ tam = 40, className = "" }: { tam?: number; className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 flex-col items-center justify-center rounded-full font-black italic leading-none ${className}`}
      style={{ width: tam, height: tam, background: NARANJA, color: "#1c0a02", boxShadow: tam >= 28 ? "0 6px 18px -4px rgb(249 115 22 / .7), inset 0 -3px 6px rgb(0 0 0 / .3)" : "0 2px 6px -2px rgb(249 115 22 / .6)" }}
      title="Club 225: levantó 225 lb en el Bench Press"
      aria-label="Club 225"
    >
      <span style={{ fontSize: Math.max(8, Math.round(tam * 0.32)) }}>225</span>
      {tam >= 36 && <span className="not-italic" style={{ fontSize: Math.round(tam * 0.13), letterSpacing: ".12em" }}>CLUB</span>}
    </span>
  );
}

/** Pastilla "Club 225". */
export function PastillaClub225() {
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full py-0.5 pl-0.5 pr-2.5 text-[11px] font-black uppercase tracking-wider text-white"
      style={{ background: "linear-gradient(135deg, #fdba74, #f97316 45%, #9a3412)", boxShadow: "0 2px 10px -2px rgb(249 115 22 / .6)" }}
      title="Club 225: levantó 225 lb en el Bench Press"
    >
      <span className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full bg-fondo">
        <Dumbbell size={12} strokeWidth={2.4} color="#fb923c" aria-hidden />
      </span>
      Club 225
    </span>
  );
}
