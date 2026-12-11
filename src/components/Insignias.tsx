import { resultado } from "@/lib/formato";

/**
 * Insignias Estándar NFL (Checo 2026-12-11): una por prueba cuando la marca queda dentro del rango
 * promedio NFL de su posición (40 yd, Shuttle, Broad, Vertical) + la Insignia 225 del Bench.
 * Con las 5 = Gold Standard. Solo iconos, sin texto, para no saturar la app.
 * Colores sólidos (sin gradientes con id) para que funcionen aunque haya varias en la página.
 */
export const ORDEN_INSIGNIAS = ["40Y_DASH", "20Y_SHUTTLE", "BROAD_JUMP", "VERTICAL_JUMP", "BENCH_PRESS"] as const;
export type CodigoInsignia = (typeof ORDEN_INSIGNIAS)[number];
export interface Insignia { prueba_codigo: CodigoInsignia; mejor: number | null; umbral: number | null; combine: string; fecha: string }

const ORO = "#f5c542";
const ORO_OSC = "#b7791f";
const ESCUDO = "M50 5 L90 19 V50 C90 74 72 90 50 96 C28 90 10 74 10 50 V19 Z";
const NOMBRE: Record<CodigoInsignia, string> = {
  "40Y_DASH": "40 Yard Dash", "20Y_SHUTTLE": "20 Yard Shuttle", BROAD_JUMP: "Broad Jump", VERTICAL_JUMP: "Vertical Jump", BENCH_PRESS: "Bench Press",
};

function Dibujo({ codigo }: { codigo: CodigoInsignia }) {
  switch (codigo) {
    case "40Y_DASH":
      return (<>
        <text x="55" y="62" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="36" fill={ORO}>40</text>
        <rect x="14" y="36" width="14" height="5" rx="2" fill={ORO_OSC} /><rect x="10" y="46" width="16" height="5" rx="2" fill={ORO} /><rect x="14" y="56" width="12" height="5" rx="2" fill={ORO_OSC} />
      </>);
    case "20Y_SHUTTLE":
      return (<>
        <path d="M24 62 L38 36 L52 62 L66 36" fill="none" stroke={ORO} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M59 34 L68 33 L70 42" fill="none" stroke={ORO} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case "BROAD_JUMP":
      return (<>
        <path d="M22 62 Q48 18 74 58" fill="none" stroke={ORO} strokeWidth="8" strokeLinecap="round" />
        <path d="M65 55 L75 60 L77 49" fill="none" stroke={ORO} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="18" y="66" width="64" height="5" rx="2" fill={ORO_OSC} />
      </>);
    case "VERTICAL_JUMP":
      return (<>
        <rect x="32" y="20" width="36" height="6" rx="2" fill={ORO_OSC} />
        <path d="M50 70 V34" stroke={ORO} strokeWidth="9" strokeLinecap="round" />
        <path d="M37 45 L50 31 L63 45" fill="none" stroke={ORO} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case "BENCH_PRESS":
      return (<>
        <rect x="18" y="46" width="64" height="8" rx="3" fill={ORO} />
        <rect x="24" y="30" width="11" height="40" rx="3" fill={ORO} />
        <rect x="65" y="30" width="11" height="40" rx="3" fill={ORO} />
      </>);
  }
}

function textoInsignia(i: Insignia) {
  if (i.prueba_codigo === "BENCH_PRESS") return `Insignia 225: levantó 225 lb en el Bench Press (${i.combine})`;
  return `${NOMBRE[i.prueba_codigo]} dentro del promedio NFL de su posición: ${resultado(i.prueba_codigo, i.mejor)} (${i.combine})`;
}

/** Una insignia chica (solo dibujo). Gris si aún no la tiene. */
export function InsigniaPrueba({ codigo, ganada, tam = 26 }: { codigo: CodigoInsignia; ganada?: Insignia; tam?: number }) {
  const t = ganada ? textoInsignia(ganada) : `${NOMBRE[codigo]}: aún no alcanza el promedio NFL de su posición`;
  return (
    <svg width={tam} height={tam} viewBox="0 0 100 100" role="img" aria-label={t} className="shrink-0" style={ganada ? undefined : { filter: "grayscale(1)", opacity: 0.28 }}>
      <title>{t}</title>
      <path d={ESCUDO} fill="#0f172a" stroke={ORO} strokeWidth="8" />
      <Dibujo codigo={codigo} />
    </svg>
  );
}

/** Gold Standard: escudo dorado con estrella (y "5 / 5" en tamaño grande). */
export function GoldStandard({ tam = 22 }: { tam?: number }) {
  const t = "Gold Standard: alcanzó el estándar NFL de su posición en las 5 pruebas";
  return (
    <svg width={tam} height={tam} viewBox="0 0 100 100" role="img" aria-label={t} className="shrink-0" style={tam >= 40 ? { filter: "drop-shadow(0 6px 16px rgb(245 197 66 / .55))" } : undefined}>
      <title>{t}</title>
      <path d="M50 4 L90 18 V50 C90 74 72 90 50 97 C28 90 10 74 10 50 V18 Z" fill={ORO} stroke="#7a4b05" strokeWidth="4" />
      <path d="M50 4 L90 18 V50 C90 60 86 68 80 75 C60 40 40 25 12 22 V18 Z" fill="#fff3c4" opacity=".35" />
      <path d="M50 26 L56.5 42 L73 43 L60 53.5 L64.5 70 L50 60.5 L35.5 70 L40 53.5 L27 43 L43.5 42 Z" fill="#0f172a" />
      {tam >= 40 && <text x="50" y="86" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="12" fill="#0f172a">5 / 5</text>}
    </svg>
  );
}

/** Fila del perfil: las 5 insignias (las que faltan en gris) y "N de 5" o "Gold Standard". */
export function FilaInsignias({ insignias }: { insignias: Insignia[] }) {
  const por = new Map(insignias.map((i) => [i.prueba_codigo, i]));
  const n = ORDEN_INSIGNIAS.filter((c) => por.has(c)).length;
  if (n === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 lg:justify-start" aria-label="Insignias Estándar NFL">
      {ORDEN_INSIGNIAS.map((c) => <InsigniaPrueba key={c} codigo={c} ganada={por.get(c)} />)}
      {n === 5
        ? <span className="ml-1.5 text-sm font-extrabold" style={{ color: ORO }}>Gold Standard</span>
        : <span className="ml-1.5 text-xs text-suave">{n} de 5</span>}
    </div>
  );
}
