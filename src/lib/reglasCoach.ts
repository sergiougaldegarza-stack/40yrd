import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { VERSION_LEGAL } from "@/lib/documentoLegal";

/** ¿El coach ya aceptó las Reglas para Coaches de la versión vigente? El Admin General no las necesita. */
export async function aceptoReglasCoach(u: { id: string; rol: string }): Promise<string | null | true> {
  if (u.rol !== "coach") return true;
  const { data } = await supabaseAdmin().from("aceptaciones_reglas_coach").select("aceptado_en").eq("usuario_id", u.id).eq("version", VERSION_LEGAL).maybeSingle();
  return data?.aceptado_en ?? null;
}
