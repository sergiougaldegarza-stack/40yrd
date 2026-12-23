import type { NextConfig } from "next";

/** Protecciones del navegador para todo el sitio (revisión de seguridad, Checo 2026-12-16). */
const encabezadosSeguridad = [
  // Ningún otro sitio puede meter 40 YRD dentro de su página (evita engaños tipo "clickjacking").
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  // Solo HTTPS durante 2 años, también en www.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // El navegador no "adivina" el tipo de un archivo (p. ej. un comprobante subido).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Al salir a otro sitio no se manda la dirección completa de la página.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // La página no pide micrófono, ubicación ni pagos del navegador.
  { key: "Permissions-Policy", value: "microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    const noIndex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/:path*", headers: encabezadosSeguridad },
      // Archivos y enlaces que no son páginas (QR, descargas, API, Field Record): fuera de buscadores.
      ...["/qr/:path*", "/api/:path*", "/admin/:path*", "/coach-data/:path*", "/field/:path*", "/atletas/:path*"].map((source) => ({ source, headers: noIndex })),
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  // La plantilla oficial del Combine se lee en el servidor al descargarla con inscritos
  outputFileTracingIncludes: { "/admin/combines/[id]/plantilla": ["./plantillas/**"], "/admin/combines/[id]/drills": ["./plantillas/**"] },
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
