import Link from "next/link";
import { usuarioActual, type Rol } from "@/lib/auth";
import { Logo } from "./Logo";
import { salir } from "@/app/entrar/acciones";
import { LogOut } from "lucide-react";
import { EnlaceNav } from "./EnlaceNav";
import { Icono, type NombreIcono } from "./Icono";

type Item = { href: string; texto: string; icono: NombreIcono };
const menus: Record<Rol | "visitante", Item[]> = {
  visitante: [
    { href: "/", texto: "TOP 25", icono: "top25" },
    { href: "/pruebas", texto: "Pruebas", icono: "pruebas" },
    { href: "/records", texto: "Récords", icono: "records" },
    { href: "/registro", texto: "Pre-registro", icono: "registro" },
  ],
  atleta: [
    { href: "/mi-perfil", texto: "Mi perfil", icono: "perfil" },
    { href: "/", texto: "TOP 25", icono: "top25" },
    { href: "/pruebas", texto: "Pruebas", icono: "pruebas" },
    { href: "/records", texto: "Récords", icono: "records" },
  ],
  coach: [
    { href: "/", texto: "TOP 25", icono: "top25" },
    { href: "/pruebas", texto: "Pruebas", icono: "pruebas" },
    { href: "/records", texto: "Récords", icono: "records" },
  ],
  admin_combine: [
    { href: "/admin", texto: "Dashboard", icono: "dashboard" },
    { href: "/admin/atletas", texto: "Atletas", icono: "atletas" },
    { href: "/admin/combines", texto: "Combines", icono: "combines" },
    { href: "/", texto: "TOP 25", icono: "top25" },
  ],
  admin_general: [
    { href: "/admin", texto: "Dashboard", icono: "dashboard" },
    { href: "/admin/atletas", texto: "Atletas", icono: "atletas" },
    { href: "/admin/combines", texto: "Combines", icono: "combines" },
    { href: "/admin/usuarios", texto: "Usuarios", icono: "usuarios" },
    { href: "/", texto: "TOP 25", icono: "top25" },
  ],
};

const nombreRol: Record<Rol, string> = { admin_general: "Admin General", admin_combine: "Admin Combine", atleta: "Atleta", coach: "Coach" };

export async function Navegacion() {
  const u = await usuarioActual();
  const rol = u?.estado === "activo" ? u.rol : null;
  const items = menus[rol ?? "visitante"];
  return (
    <>
      {/* Barra superior tipo transmisión deportiva */}
      <header className="sticky top-0 z-30 border-b border-borde bg-[#0b1222]/95 backdrop-blur">
        <div className="h-[3px] bg-gradient-to-r from-marca via-marca/60 to-transparent" />
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 md:px-8">
          <Link href="/" className="shrink-0"><Logo /></Link>
          <nav className="hidden flex-1 items-center md:flex">
            {items.map((i) => <EnlaceNav key={i.href} {...i} />)}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            {u ? (
              <>
                <span className="hidden text-right leading-tight lg:block">
                  <span className="block max-w-40 truncate font-semibold">{u.nombre}</span>
                  {rol && <span className="block text-[11px] uppercase tracking-wider text-marca">{nombreRol[rol]}</span>}
                </span>
                <form action={salir}><button className="btn btn-sec min-h-9 px-3 text-xs"><LogOut size={14} aria-hidden /> Salir</button></form>
              </>
            ) : (
              <Link href="/entrar" className="btn btn-marca min-h-9 px-4 text-xs uppercase tracking-wide"><Icono nombre="entrar" tam={14} /> Entrar</Link>
            )}
          </div>
        </div>
      </header>
      {/* Celular: barra inferior */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid border-t border-borde bg-[#0b1222]/95 backdrop-blur md:hidden" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map((i) => <EnlaceNav key={i.href} {...i} movil />)}
      </nav>
    </>
  );
}
