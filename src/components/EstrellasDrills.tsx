/**
 * Estrellas de Position Drills (Checo 2026-12-10): calificación propia de 1 a 5,
 * aparte de las estrellas del Combine, en el verde aqua de la marca.
 * Sin calificación (null) se muestran las 5 vacías.
 */
export function EstrellasDrills({ valor, className = "text-lg" }: { valor: number | null; className?: string }) {
  const n = valor == null ? 0 : Math.max(0, Math.min(5, Math.round(valor)));
  return (
    <span className={`tracking-wider ${className}`} aria-label={valor == null ? "Position Drills: pendiente" : `Position Drills: ${n} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= n ? "text-marca" : "text-marca/25"} style={i <= n ? { textShadow: "0 0 6px rgb(0 199 149 / .5)" } : undefined}>★</span>
      ))}
    </span>
  );
}
