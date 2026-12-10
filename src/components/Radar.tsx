import type { Area } from "@/lib/scoring";

const AREAS: Area[] = ["Velocidad", "Agilidad", "Fuerza", "Potencia"];
const COLOR: Record<Area, string> = { Velocidad: "#38bdf8", Agilidad: "#a78bfa", Fuerza: "#fb923c", Potencia: "#f472b6" };

/** Radar por área (Módulo 10, sección 8): solo informativo. */
export function Radar({ valores }: { valores: Record<Area, number | null> }) {
  const c = 110, R = 80;
  const punto = (i: number, v: number) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / AREAS.length;
    return [c + Math.cos(ang) * R * (v / 100), c + Math.sin(ang) * R * (v / 100)];
  };
  const poly = (v: (i: number) => number) => AREAS.map((_, i) => punto(i, v(i)).join(",")).join(" ");
  return (
    <svg viewBox="-45 0 310 220" className="mx-auto w-full max-w-80" role="img" aria-label="Puntuación por área">
      {[25, 50, 75].map((n) => <polygon key={n} points={poly(() => n)} fill="none" stroke="#334155" strokeWidth="1" />)}
      <polygon points={poly(() => 100)} fill="none" stroke="#94a3b8" strokeDasharray="4 3" strokeWidth="1.2" />
      <polygon points={poly((i) => valores[AREAS[i]] ?? 0)} fill="rgb(0 199 149 / .25)" stroke="#00c795" strokeWidth="2" />
      {AREAS.map((a, i) => {
        const [x, y] = punto(i, 128);
        return (
          <text key={a} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="11" fill={COLOR[a]} fontWeight="600">
            {a} {valores[a] != null ? Math.round(valores[a]!) : "—"}
          </text>
        );
      })}
    </svg>
  );
}
