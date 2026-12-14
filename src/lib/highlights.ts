/**
 * Highlights (Checo 2026-12-14): un solo link por atleta a donde tiene sus videos.
 * 40 YRD solo guarda el link, nunca el video. Solo sitios que ya moderan su contenido (Checo 2026-12-14).
 */
export const MAX_LARGO_HIGHLIGHTS = 500;

export const SITIOS_HIGHLIGHTS = [
  { nombre: "YouTube", dominios: ["youtube.com", "youtu.be"] },
  { nombre: "Hudl", dominios: ["hudl.com"] },
  { nombre: "Instagram", dominios: ["instagram.com"] },
  { nombre: "TikTok", dominios: ["tiktok.com"] },
  { nombre: "Google Drive", dominios: ["drive.google.com"] },
  { nombre: "Vimeo", dominios: ["vimeo.com"] },
] as const;

export const TEXTO_SITIOS = "YouTube, Hudl, Instagram, TikTok, Google Drive o Vimeo";

function sitioPermitido(host: string) {
  const h = host.toLowerCase();
  return SITIOS_HIGHLIGHTS.some((s) => s.dominios.some((d) => h === d || h.endsWith(`.${d}`)));
}

/** Devuelve el link limpio (o null si viene vacío) o un mensaje de error. */
export function normalizarHighlights(valor: unknown): { url: string | null } | { error: string } {
  let v = String(valor ?? "").trim();
  if (!v) return { url: null };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) v = `https://${v}`;
  if (v.length > MAX_LARGO_HIGHLIGHTS) return { error: "El link es demasiado largo." };
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    return { error: "El link no es válido. Cópialo completo desde tu navegador." };
  }
  if (u.protocol !== "https:") return { error: "El link debe empezar con https://" };
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname) || u.username || u.password) return { error: "El link no es válido. Cópialo completo desde tu navegador." };
  if (!sitioPermitido(u.hostname)) return { error: `Solo aceptamos links de ${TEXTO_SITIOS}.` };
  return { url: u.toString() };
}
