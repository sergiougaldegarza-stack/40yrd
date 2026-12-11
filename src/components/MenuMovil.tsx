"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal, X } from "lucide-react";
import { Icono, type NombreIcono } from "./Icono";

type Item = { href: string; texto: string; icono: NombreIcono };
const esActivo = (ruta: string, href: string) => (href === "/" || href === "/admin" ? ruta === href : ruta === href || ruta.startsWith(`${href}/`));

/** Celular: barra inferior con 4 secciones + «Más» (Checo 2026-12-11: con 10 íconos se encimaban). */
export function MenuMovil({ items }: { items: Item[] }) {
  const ruta = usePathname();
  // Se cierra solo al cambiar de sección: queda abierto únicamente en la ruta donde se abrió.
  const [abiertoEn, setAbiertoEn] = useState<string | null>(null);
  const abierto = abiertoEn === ruta;
  const setAbierto = (v: boolean | ((x: boolean) => boolean)) => setAbiertoEn((typeof v === "function" ? v(abierto) : v) ? ruta : null);
  const cabe = items.length <= 5;
  const fijos = cabe ? items : items.slice(0, 4);
  const resto = cabe ? [] : items.slice(4);
  const restoActivo = resto.some((i) => esActivo(ruta, i.href));
  const boton = (activo: boolean) => `flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold leading-tight ${activo ? "text-marca" : "text-suave"}`;
  return (
    <>
      {abierto && (
        <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setAbierto(false)}>
          <div className="absolute inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] rounded-t-2xl border-t border-borde bg-[#0b1222] p-4" onClick={(e) => e.stopPropagation()}>
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-suave/70">Más secciones</p>
            <div className="grid grid-cols-3 gap-2">
              {resto.map((i) => {
                const a = esActivo(ruta, i.href);
                return (
                  <Link key={i.href} href={i.href} className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center text-xs font-semibold ${a ? "border-marca bg-marca/10 text-marca" : "border-borde bg-tarjeta text-texto"}`}>
                    <Icono nombre={i.icono} tam={22} />{i.texto}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid border-t border-borde bg-[#0b1222]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        style={{ gridTemplateColumns: `repeat(${fijos.length + (resto.length ? 1 : 0)}, minmax(0, 1fr))` }}>
        {fijos.map((i) => (
          <Link key={i.href} href={i.href} className={boton(esActivo(ruta, i.href))}>
            <Icono nombre={i.icono} tam={20} /><span className="w-full truncate text-center">{i.texto}</span>
          </Link>
        ))}
        {resto.length > 0 && (
          <button type="button" onClick={() => setAbierto((v) => !v)} className={boton(abierto || restoActivo)} aria-expanded={abierto}>
            {abierto ? <X size={20} aria-hidden /> : <MoreHorizontal size={20} aria-hidden />}<span>Más</span>
          </button>
        )}
      </nav>
    </>
  );
}
