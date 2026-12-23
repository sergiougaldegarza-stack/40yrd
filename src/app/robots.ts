import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://40yrd.mx";

/** No se bloquea nada aquí: los perfiles se quitan con noindex, que Google solo lee si puede entrar (Checo 2026-12-23). */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${BASE}/sitemap.xml` };
}
