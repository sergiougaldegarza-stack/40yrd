"use server";
import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { supabaseAdmin, supabaseServidor } from "@/lib/supabase/server";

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
    const { data, error } = await sb.auth.verifyOtp({ token_hash, type });
    // Coach que confirma su correo: queda registrado y sigue pendiente de aprobación (Checo 2026-12-14)
    if (!error && data.user && type !== "recovery") {
      const admin = supabaseAdmin();
      const { data: u } = await admin.from("usuarios").select("rol, estado").eq("id", data.user.id).maybeSingle();
      if (u?.rol === "coach") {
        await admin.from("coaches").update({ correo_confirmado_en: new Date().toISOString() }).eq("usuario_id", data.user.id).is("correo_confirmado_en", null);
        if (u.estado !== "activo") {
          await sb.auth.signOut({ scope: "local" });
          redirect("/entrar?correo=confirmado");
        }
        redirect("/coach-data");
      }
    }
    if (!error) redirect(type === "recovery" ? "/cambiar-contrasena" : "/mi-perfil?bienvenida=1");
  }
  redirect("/entrar?enlace=vencido");
}
