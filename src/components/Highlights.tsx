/** Ícono de Highlights (Checo 2026-12-14): abre el link de videos del atleta en otra pestaña. */
export function IconoPlay({ tam = 18, activo = true }: { tam?: number; activo?: boolean }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill={activo ? "#00c795" : "none"} stroke={activo ? "#00c795" : "currentColor"} strokeWidth="1.6" />
      <path d="M10 7.8v8.4l6.6-4.2z" fill={activo ? "#0f172a" : "currentColor"} />
    </svg>
  );
}

export function BotonHighlights({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow ugc"
      className="inline-flex items-center gap-1.5 rounded-full border border-marca/50 bg-marca/10 py-1 pl-1 pr-3 text-xs font-bold uppercase tracking-wider text-marca transition hover:bg-marca/20"
      title="Ver highlights (se abre en otra pestaña)">
      <IconoPlay tam={20} />
      Highlights
    </a>
  );
}
