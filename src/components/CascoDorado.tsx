import { FootballHelmet } from "lucide-react";

/**
 * Casco Dorado (Checo 2026-12-11): distintivo propio de 40 YRD para un nuevo récord
 * personal en una prueba. Reemplaza la pastilla "Nuevo récord personal".
 */
const ORO = "radial-gradient(circle at 35% 30%, #fff3c4, #f5c542 45%, #a16207)";

/** Sello redondo dorado con el casco. */
export function SelloCasco({ tam = 40, className = "" }: { tam?: number; className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${className}`}
      style={{ width: tam, height: tam, background: ORO, boxShadow: tam >= 28 ? "0 6px 18px -4px rgb(245 197 66 / .7), inset 0 -3px 6px rgb(0 0 0 / .25)" : "0 2px 6px -2px rgb(245 197 66 / .6)" }}
      title="Casco Dorado: nuevo récord personal"
      aria-label="Casco Dorado"
    >
      <FootballHelmet size={Math.round(tam * 0.56)} strokeWidth={2.3} color="#3b2a05" aria-hidden />
    </span>
  );
}

/** Pastilla "Casco Dorado". */
export function PastillaCasco() {
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full py-0.5 pl-0.5 pr-2.5 text-[11px] font-extrabold uppercase tracking-wider"
      style={{ color: "#1a1204", background: "linear-gradient(135deg, #fde68a, #f5c542 45%, #b7791f)", boxShadow: "0 2px 10px -2px rgb(245 197 66 / .6)" }}
    >
      <span className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full bg-fondo">
        <FootballHelmet size={12} strokeWidth={2.4} color="#f5c542" aria-hidden />
      </span>
      Casco Dorado
    </span>
  );
}
