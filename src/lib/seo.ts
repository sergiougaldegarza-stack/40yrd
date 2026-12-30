import type { Metadata } from "next";

/** Páginas generales que sí salen en buscadores (Checo 2026-12-23). Todo lo demás hereda noindex del layout. */
export const INDEXAR: Metadata["robots"] = { index: true, follow: true };

/** Mapa del sitio: solo páginas generales, nunca perfiles ni listados de atletas. */
export const PAGINAS_GENERALES = ["/", "/pruebas", "/records", "/registrarme", "/registro", "/registro-coach", "/privacidad", "/football-iq"] as const;
