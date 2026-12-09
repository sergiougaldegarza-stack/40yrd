import Link from "next/link";
import { usuarioActual, type Rol } from "@/lib/auth";
import { Logo } from "./Logo";
import { salir } from "@/app/entrar/acciones";

type Item = { href: string; texto: string; icono: string };
const menus: Record<Rol | "visitante", Item[]> = {
  visitante: [
    { href: "/", texto: "TOP 25", icono: "🏆" },
    { href: "/pruebas", texto: "Pruebas", icono: "⏱️" },
    { href: "/records", texto: "Récords", icono: "📜" },
    { href: "/registro", texto: "Pre-registro", icono: "📝" },
    { href: "/entrar", texto: "Entrar", icono: "👤" },
  ],
  atleta: [
    { href: "/mi-perfil", texto: "Mi perfil", icono: "👤" },
    { href: "/", texto: "TOP 25", icono: "🏆" },
    { href: "/pruebas", texto: "Pruebas", icono: "⏱️" },
    { href: "/records", texto: "Récords", icono: "📜" },
  ],
  coach: [
    { href: "/", texto: "TOP 25", icono: "🏆" },
    { href: "/pruebas", texto: "Pruebas", icono: "⏱️" },
    { href: "/records", texto: "Récords", icono: "📜" },
  ],
  admin_combine: [
    { href: "/admin", texto: "Dashboard", icono: "📊" },
    { href: "/admin/atletas", texto: "Atletas", icono: "👥" },
    { href: "/admin/combines", texto: "Combines", icono: "🏟️" },
    { href: "/", texto: "TOP 25", icono: "🏆" },
  ],
  admin_general: [
    { href: "/admin", texto: "Dashboard", icono: "📊" },
    { href: "/admin/atletas", texto: "Atletas", icono: "👥" },
    { href: "/admin/combines", texto: "Combines", icono: "🏟️" },
    { href: "/admin/usuarios", texto: "Usuarios", icono: "🔑" },
    { href: "/", texto: "TOP 25", icono: "🏆" },
  ],
};

export async function Navegacion() {
  const u = await usuarioActual();
  const items = menus[u?.estado === "activo" ? u.rol : "visitante"];
  return (
    <>
      {/* Computadora: barra lateral */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-borde bg-fondo p-5 md:flex">
        <Link href="/" className="mb-8"><Logo /></Link>
        <nav className="flex flex-col gap-1">
          {items.map((i) => (
            <Link key={i.href} href={i.href} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-suave hover:bg-tarjeta hover:text-texto">
              <span aria-hidden>{i.icono}</span> {i.texto}
            </Link>
          ))}
        </nav>
        {u && (
          <div className="mt-auto border-t border-borde pt-4 text-sm">
            <p className="truncate font-medium">{u.nombre}</p>
            <form action={salir}><button className="mt-2 text-suave hover:text-texto">Cerrar sesión</button></form>
          </div>
        )}
      </aside>
      {/* Celular: encabezado y barra inferior */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-borde bg-fondo/95 px-4 py-3 backdrop-blur md:hidden">
        <Link href="/"><Logo /></Link>
        {u && <form action={salir}><button className="text-sm text-suave">Salir</button></form>}
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid border-t border-borde bg-fondo md:hidden" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map((i) => (
          <Link key={i.href} href={i.href} className="flex min-h-14 flex-col items-center justify-center text-[11px] text-suave">
            <span aria-hidden className="text-lg">{i.icono}</span>{i.texto}
          </Link>
        ))}
      </nav>
    </>
  );
}
