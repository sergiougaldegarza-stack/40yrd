import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
