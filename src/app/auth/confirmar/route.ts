import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";

/** Enlaces de los correos: confirmación del Pre-registro y recuperación de contraseña. */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const token_hash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  if (token_hash && type) {
    const sb = await supabaseServidor();
    const { error } = await sb.auth.verifyOtp({ token_hash, type });
    if (!error) {
      const destino = type === "recovery" ? "/cambiar-contrasena" : "/mi-perfil?bienvenida=1";
      return NextResponse.redirect(new URL(destino, url.origin));
    }
  }
  return NextResponse.redirect(new URL("/entrar?enlace=vencido", url.origin));
}
