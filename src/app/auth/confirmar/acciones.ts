"use server";
import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { supabaseServidor } from "@/lib/supabase/server";

/**
 * Se ejecuta solo cuando la persona pulsa el botón (POST). Así los revisores
 * de enlaces de Hotmail/Outlook, que abren el enlace por su cuenta (GET),
 * ya no gastan el enlace de un solo uso.
 */
export async function confirmarEnlace(form: FormData) {
  const token_hash = String(form.get("token_hash") ?? "");
  const type = String(form.get("type") ?? "") as EmailOtpType;
  if (token_hash && type) {
    const sb = await supabaseServidor();
    const { error } = await sb.auth.verifyOtp({ token_hash, type });
    if (!error) redirect(type === "recovery" ? "/cambiar-contrasena" : "/mi-perfil?bienvenida=1");
  }
  redirect("/entrar?enlace=vencido");
}
