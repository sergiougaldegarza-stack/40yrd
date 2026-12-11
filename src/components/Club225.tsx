/**
 * Insignia 225 (Checo 2026-12-11): distintivo permanente de quien levantó 225 lb en el Bench Press
 * de un Combine publicado. Solo el icono (sin texto), para no saturar la app: va en el encabezado del
 * perfil y junto al nombre en TOP 25 y Atletas. Va aparte de las estrellas (solo puntuación overall).
 * Colores sólidos (sin gradientes con id) para que funcione aunque haya varias en la misma página.
 */
const ORO = "#f5c542";
const ORO_OSCURO = "#b7791f";
const ORO_CLARO = "#fde68a";

export function SelloClub225({ tam = 22, className = "" }: { tam?: number; className?: string }) {
  const grande = tam >= 40;
  return (
    <svg
      width={tam}
      height={tam}
      viewBox="0 0 100 100"
      className={`inline-block shrink-0 ${className}`}
      style={grande ? { filter: "drop-shadow(0 6px 14px rgb(245 197 66 / .45))" } : undefined}
      role="img"
      aria-label="Insignia 225: levantó 225 lb en el Bench Press"
    >
      <title>Levantó 225 lb en el Bench Press</title>
      {grande ? (
        <>
          <path d="M50 4 L90 18 V50 C90 74 72 90 50 97 C28 90 10 74 10 50 V18 Z" fill="#0f172a" stroke={ORO} strokeWidth="5" />
          <rect x="16" y="47" width="68" height="5" rx="2" fill={ORO} />
          <rect x="22" y="33" width="7" height="33" rx="2" fill={ORO} />
          <rect x="30" y="36" width="6" height="27" rx="2" fill={ORO_OSCURO} />
          <rect x="64" y="36" width="6" height="27" rx="2" fill={ORO_OSCURO} />
          <rect x="71" y="33" width="7" height="33" rx="2" fill={ORO} />
          <rect x="23" y="35" width="2" height="12" rx="1" fill={ORO_CLARO} />
          <rect x="72" y="35" width="2" height="12" rx="1" fill={ORO_CLARO} />
          <text x="50" y="84" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="15" fill={ORO}>225</text>
        </>
      ) : (
        <>
          <path d="M50 5 L90 19 V50 C90 74 72 90 50 96 C28 90 10 74 10 50 V19 Z" fill="#0f172a" stroke={ORO} strokeWidth="8" />
          <rect x="18" y="46" width="64" height="8" rx="3" fill={ORO} />
          <rect x="24" y="30" width="11" height="40" rx="3" fill={ORO} />
          <rect x="65" y="30" width="11" height="40" rx="3" fill={ORO} />
        </>
      )}
    </svg>
  );
}
