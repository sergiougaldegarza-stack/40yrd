import "server-only";
import { redirect } from "next/navigation";
import { supabaseServidor } from "./supabase/server";

export type Rol = "admin_general" | "admin_combine" | "atleta" | "coach";
export interface UsuarioActual {
  id: string;
  rol: Rol;
  estado: string;
  nombre: string;
  debe_cambiar_contrasena: boolean;
}

/** Usuario con sesión, o null. Siempre valida con el servidor de Supabase. */
export async function usuarioActual(): Promise<UsuarioActual | null> {
  const sb = await supabaseServidor();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: u } = await sb
    .from("usuarios")
    .select("id, rol, estado, nombre, debe_cambiar_contrasena")
    .eq("id", data.user.id)
    .maybeSingle();
  return (u as UsuarioActual) ?? null;
}

/** Corta la petición si el usuario no tiene uno de los roles. */
export async function requiereRol(...roles: Rol[]): Promise<UsuarioActual> {
  const u = await usuarioActual();
  if (!u || u.estado !== "activo") redirect("/entrar");
  if (!roles.includes(u.rol)) redirect("/");
  return u;
}

export const esAdmin = (u: UsuarioActual | null) => !!u && (u.rol === "admin_general" || u.rol === "admin_combine");

/** Correo interno de Auth para atletas: entran con su documento, no con correo. */
export const correoInternoAtleta = (documento: string) =>
  `${documento.trim().toLowerCase().replace(/[^a-z0-9]/g, "")}@atleta.40yrd.mx`;
