import Link from "next/link";
import { usuarioActual, type Rol } from "@/lib/auth";
import { Logo } from "./Logo";
import { salir } from "@/app/entrar/acciones";
import { LogOut } from "lucide-react";
import { EnlaceNav } from "./EnlaceNav";
import { MenuMovil } from "./MenuMovil";
import { Icono, type NombreIcono } from "./Icono";

type Item = { href: string; texto: string; icono: NombreIcono };
const menus: Record<Rol | "visitante", Item[]> = {
  visitante: [
    { href: "/", texto: "TOP 25", icono: "top25" },
    { href: "/ranking", texto: "Ranking", icono: "premio" },
    { href: "/atletas", texto: "Atletas", icono: "atletas" },
    { href: "/pruebas", texto: "Pruebas", icono: "pruebas" },
    { href: "/football-iq", texto: "Football IQ", icono: "iq" },
    { href: "/records", texto: "Récords", icono: "records" },
    { href: "/registrarme", texto: "Pre-registro", icono: "registro" },
  ],
  atleta: [
    { href: "/", texto: "TOP 25", icono: "top25" },
    { href: "/ranking", texto: "Ranking", icono: "premio" },
    { href: "/atletas", texto: "Atletas", icono: "atletas" },
    { href: "/1vs1", texto: "1 vs 1", icono: "vs" },
    { href: "/mi-perfil", texto: "Mi perfil", icono: "perfil" },
    { href: "/pruebas", texto: "Pruebas", icono: "pruebas" },
    { href: "/football-iq", texto: "Football IQ", icono: "iq" },
    { href: "/records", texto: "Récords", icono: "records" },
  ],
  coach: [
    { href: "/coach-data", texto: "Coach Data", icono: "coachData" },
    { href: "/", texto: "TOP 25", icono: "top25" },
    { href: "/ranking", texto: "Ranking", icono: "premio" },
    { href: "/atletas", texto: "Atletas", icono: "atletas" },
    { href: "/1vs1", texto: "1 vs 1", icono: "vs" },
    { href: "/pruebas", texto: "Pruebas", icono: "pruebas" },
    { href: "/football-iq", texto: "Football IQ", icono: "iq" },
    { href: "/records", texto: "Récords", icono: "records" },
  ],
  admin_combine: [
    { href: "/", texto: "TOP 25", icono: "top25" },
    { href: "/ranking", texto: "Ranking", icono: "premio" },
    { href: "/atletas", texto: "Atletas", icono: "atletas" },
    { href: "/1vs1", texto: "1 vs 1", icono: "vs" },
    { href: "/pruebas", texto: "Pruebas", icono: "pruebas" },
    { href: "/football-iq", texto: "Football IQ", icono: "iq" },
    { href: "/records", texto: "Récords", icono: "records" },
    { href: "/admin/atletas", texto: "Pre-registros", icono: "registro" },
    { href: "/admin/combines", texto: "Combines", icono: "combines" },
  ],
  admin_general: [
    { href: "/", texto: "TOP 25", icono: "top25" },
    { href: "/ranking", texto: "Ranking", icono: "premio" },
    { href: "/atletas", texto: "Atletas", icono: "atletas" },
    { href: "/1vs1", texto: "1 vs 1", icono: "vs" },
    { href: "/pruebas", texto: "Pruebas", icono: "pruebas" },
    { href: "/football-iq", texto: "Football IQ", icono: "iq" },
    { href: "/records", texto: "Récords", icono: "records" },
    { href: "/admin/atletas", texto: "Pre-registros", icono: "registro" },
    { href: "/admin/combines", texto: "Combines", icono: "combines" },
    { href: "/coach-data", texto: "Coach Data", icono: "coachData" },
    { href: "/admin/coaches", texto: "Coaches", icono: "coaches" },
    { href: "/admin", texto: "Dashboard", icono: "dashboard" },
    { href: "/admin/usuarios", texto: "Usuarios", icono: "usuarios" },
  ],
};

const nombreRol: Record<Rol, string> = { admin_general: "Admin General", admin_combine: "Admin Combine", atleta: "Atleta", coach: "Coach" };

export async function Navegacion() {
  const u = await usuarioActual();
  const rol = u?.estado === "activo" ? u.rol : null;
  const items = menus[rol ?? "visitante"];
  return (
    <>
      {/* Computadora: barra lateral izquierda */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-borde bg-[#0b1222] md:flex">
        <div className="h-[3px] bg-gradient-to-r from-marca via-marca/60 to-transparent" />
        <div className="barra-fina flex min-h-0 flex-1 flex-col overflow-y-auto p-5">
          <Link href="/" className="mb-8 mt-1"><Logo tam="menu" /></Link>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-suave/70">Secciones</p>
          <nav className="flex flex-col gap-1">
            {items.map((i) => <EnlaceNav key={i.href} {...i} />)}
          </nav>
          <div className="mt-auto border-t border-borde pt-4 text-sm">
            {u ? (
              <>
                <p className="truncate font-semibold">{u.nombre}</p>
                {rol && <p className="text-[11px] font-bold uppercase tracking-wider text-marca">{nombreRol[rol]}</p>}
                <form action={salir}><button className="btn btn-sec mt-3 min-h-9 w-full text-xs"><LogOut size={14} aria-hidden /> Cerrar sesión</button></form>
              </>
            ) : (
              <Link href="/entrar" className="btn btn-marca min-h-10 w-full text-xs uppercase tracking-wide"><Icono nombre="entrar" tam={14} /> Entrar</Link>
            )}
          </div>
        </div>
      </aside>
      {/* Celular: encabezado */}
      <header className="sticky top-0 z-30 border-b border-borde bg-[#0b1222]/95 backdrop-blur md:hidden">
        <div className="h-[3px] bg-gradient-to-r from-marca via-marca/60 to-transparent" />
        <div className="flex h-16 items-center justify-between px-4">
          <Link href="/"><Logo tam="movil" /></Link>
          {u ? <form action={salir}><button className="btn btn-sec min-h-9 px-3 text-xs"><LogOut size={14} aria-hidden /> Salir</button></form>
            : <Link href="/entrar" className="btn btn-marca min-h-9 px-3 text-xs"><Icono nombre="entrar" tam={14} /> Entrar</Link>}
        </div>
      </header>
      {/* Celular: barra inferior */}
      <MenuMovil items={items} />
    </>
  );
}
