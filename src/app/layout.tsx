import type { Metadata } from "next";
import { Inter, Sora } from "next/font/google";
import { Suspense } from "react";
import { Navegacion } from "@/components/Navegacion";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const sora = Sora({ variable: "--font-sora", subsets: ["latin"], weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  title: { default: "40 YRD · Talento de football americano en México", template: "%s · 40 YRD" },
  description: "Combine de football americano en México: pruebas, resultados y ranking nacional.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://40yrd.mx"),
  // Buscadores (Checo 2026-12-23): por defecto NINGUNA página se indexa (perfiles, listados de atletas,
  // acceso, admin, pago). Solo las páginas generales lo activan con INDEXAR (ver src/lib/seo.ts).
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${inter.variable} ${sora.variable} antialiased`}>
      <body className="min-h-screen">
        <Suspense fallback={null}>
          <Navegacion />
        </Suspense>
        <div className="md:pl-64">
          <main className="mx-auto max-w-6xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6 md:px-8 md:pb-12 md:pt-8">
            <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-tarjeta" />}>{children}</Suspense>
          </main>
        </div>
      </body>
    </html>
  );
}
