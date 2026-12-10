import type { Area } from "@/lib/scoring";

const AREAS: Area[] = ["Velocidad", "Agilidad", "Fuerza", "Potencia"];
const COLOR: Record<Area, string> = { Velocidad: "#38bdf8", Agilidad: "#a78bfa", Fuerza: "#fb923c", Potencia: "#f472b6" };

/** Puntuación por área en medidores circulares (Checo 2026-12-10, reemplaza al radar): solo informativa. */
export function Radar({ valores }: { valores: Record<Area, number | null> }) {
  const r = 30, L = 2 * Math.PI * r;
  return (
    <div className="grid grid-cols-2 gap-y-4 py-2 sm:grid-cols-4" role="img" aria-label="Puntuación por área">
      {AREAS.map((a) => {
        const v = valores[a] != null ? Math.round(valores[a]!) : null;
        const lleno = Math.max(0, Math.min(100, v ?? 0));
        return (
          <div key={a} className="flex flex-col items-center gap-1">
            <svg viewBox="0 0 80 80" className="h-20 w-20 md:h-[5.5rem] md:w-[5.5rem]">
              <circle cx="40" cy="40" r={r} stroke="#0f172a" strokeWidth="8" fill="none" />
              <circle cx="40" cy="40" r={r} stroke={COLOR[a]} strokeWidth="8" fill="none" strokeLinecap="round"
                strokeDasharray={`${(L * lleno) / 100} ${L}`} transform="rotate(-90 40 40)" style={{ filter: `drop-shadow(0 0 4px ${COLOR[a]}66)` }} />
              <text x="40" y="47" textAnchor="middle" fontSize="20" fontWeight="900" fontStyle="italic" fill="#f8fafc">{v ?? "—"}</text>
            </svg>
            <span className="text-xs font-bold" style={{ color: COLOR[a] }}>{a}</span>
          </div>
        );
      })}
    </div>
  );
}
