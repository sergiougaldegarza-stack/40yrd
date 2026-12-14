/**
 * Ícono de Highlights (Checo 2026-12-14): cámara de video retro (handycam de los 80-90) en naranja
 * estilo Hudl. Abre el link de videos del atleta en otra pestaña.
 */
export const NARANJA_HIGHLIGHTS = "#ff6600";

export function IconoCamara({ tam = 18, activo = true }: { tam?: number; activo?: boolean }) {
  const fondo = activo ? NARANJA_HIGHLIGHTS : "none";
  const borde = activo ? NARANJA_HIGHLIGHTS : "currentColor";
  const tinta = activo ? "#0f172a" : "currentColor";
  // Detalles del casete: color del fondo para que se "recorten" sobre el cuerpo.
  const hueco = activo ? NARANJA_HIGHLIGHTS : "#0b1220";
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11.2" fill={fondo} stroke={borde} strokeWidth="1.4" />
      <rect x="7" y="6.3" width="5.2" height="2.6" rx=".6" fill={tinta} />
      <path d="M5.2 8.9h10.3a1.2 1.2 0 0 1 1.2 1.2v6.3a1.2 1.2 0 0 1-1.2 1.2H5.2A1.2 1.2 0 0 1 4 16.4v-6.3a1.2 1.2 0 0 1 1.2-1.2z" fill={tinta} />
      <path d="M16.7 10.6l3.3-1.4v7.6l-3.3-1.4z" fill={tinta} />
      <rect x="9.4" y="11.2" width="5.4" height="3.6" rx=".5" fill="none" stroke={hueco} strokeWidth=".9" />
      <circle cx="10.9" cy="13" r=".7" fill={hueco} />
      <circle cx="13.3" cy="13" r=".7" fill={hueco} />
      <circle cx="6.6" cy="11.3" r="1.05" fill="#ef4444" />
    </svg>
  );
}

export function BotonHighlights({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow ugc"
      className="inline-flex items-center gap-1.5 rounded-full border border-[#ff6600]/50 bg-[#ff6600]/10 py-1 pl-1 pr-3 text-xs font-bold uppercase tracking-wider text-[#ff6600] transition hover:bg-[#ff6600]/20"
      title="Ver highlights (se abre en otra pestaña)">
      <IconoCamara tam={20} />
      Highlights
    </a>
  );
}
