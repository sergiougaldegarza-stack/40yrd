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
      className={`relative flex h-14 items-center gap-2 px-3 text-sm font-bold uppercase tracking-wide transition-colors ${activo ? "text-texto" : "text-suave hover:text-texto"}`}
    >
      <Icono nombre={icono} tam={16} className={activo ? "text-marca" : ""} />
      {texto}
      {activo && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t bg-marca" />}
    </Link>
  );
}
