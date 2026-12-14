import { redirect } from "next/navigation";
import { usuarioActual } from "@/lib/auth";

export default async function Redirigir() {
  const u = await usuarioActual();
  if (!u) redirect("/entrar");
  if (u.debe_cambiar_contrasena) redirect("/cambiar-contrasena");
  redirect(u.rol === "atleta" ? "/mi-perfil" : u.rol === "coach" ? "/coach-data" : "/");
}
