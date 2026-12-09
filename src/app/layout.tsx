import type { Metadata } from "next";
import { Inter, Sora } from "next/font/google";
import { Suspense } from "react";
import { Navegacion } from "@/components/Navegacion";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const sora = Sora({ variable: "--font-sora", subsets: ["latin"], weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  title: { default: "40 YRD · Talento de football americano en México", template: "%s · 40 YRD" },
  description: "Resultados de Combine, TOP 25 y perfiles de atletas de football americano en México.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${inter.variable} ${sora.variable} antialiased`}>
      <body className="min-h-screen">
        <Suspense fallback={null}>
          <Navegacion />
        </Suspense>
        <div className="md:pl-60">
          <main className="mx-auto max-w-5xl px-4 pb-24 pt-6 md:px-8 md:pb-10 md:pt-10">
            <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-tarjeta" />}>{children}</Suspense>
          </main>
        </div>
      </body>
    </html>
  );
}
