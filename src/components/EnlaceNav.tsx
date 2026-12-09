"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icono, type NombreIcono } from "./Icono";

/** Enlace del menú que se marca cuando es la sección actual. */
export function EnlaceNav({ href, texto, icono, movil = false }: { href: string; texto: string; icono: NombreIcono; movil?: boolean }) {
  const ruta = usePathname();
  const activo = href === "/" || href === "/admin" ? ruta === href : ruta === href || ruta.startsWith(`${href}/`);
  if (movil)
    return (
      <Link href={href} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${activo ? "text-marca" : "text-suave"}`}>
        <Icono nombre={icono} tam={20} />{texto}
      </Link>
    );
  return (
    <Link
      href={href}
      aria-current={activo ? "page" : undefined}
      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold uppercase tracking-wide transition-colors ${activo ? "bg-marca/10 text-texto" : "text-suave hover:bg-tarjeta hover:text-texto"}`}
    >
      {activo && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-marca" />}
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${activo ? "bg-marca text-fondo shadow-[0_4px_14px_-4px_var(--color-marca)]" : "bg-tarjeta text-suave group-hover:text-marca"}`}>
        <Icono nombre={icono} tam={17} />
      </span>
      {texto}
    </Link>
  );
}
