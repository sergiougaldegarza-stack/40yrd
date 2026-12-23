import type { MetadataRoute } from "next";
import { PAGINAS_GENERALES } from "@/lib/seo";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://40yrd.mx";

/** Solo páginas generales (Checo 2026-12-23): ningún perfil ni listado de atletas. */
export default function sitemap(): MetadataRoute.Sitemap {
  return PAGINAS_GENERALES.map((p) => ({ url: `${BASE}${p === "/" ? "" : p}`, changeFrequency: p === "/" ? "weekly" : "monthly", priority: p === "/" ? 1 : 0.6 }));
}
