import Link from "next/link";
import { usuarioActual } from "@/lib/auth";
import { Icono } from "./Icono";

/** "Escribir al atleta": solo para coaches aprobados y el Admin General (M9). */
export async function BotonEscribir({ atletaId }: { atletaId: string }) {
  const u = await usuarioActual();
  if (!u || u.estado !== "activo" || (u.rol !== "coach" && u.rol !== "admin_general")) return null;
  return (
    <Link href={`/atletas/${atletaId}/mensaje`} className="inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/10 py-1 pl-1.5 pr-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/20">
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#0f172a]"><Icono nombre="coaches" tam={14} /></span>
      Escribir al atleta
    </Link>
  );
}
