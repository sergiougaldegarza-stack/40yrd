"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { requiereRol } from "@/lib/auth";
import { auditar } from "@/lib/auditoria";
import { supabaseAdmin } from "@/lib/supabase/server";
import { TEXTO_ACEPTACION_COACH, VERSION_LEGAL } from "@/lib/documentoLegal";

export type EstadoReglas = { error?: string } | undefined;

/** El coach acepta las Reglas para Coaches (una vez por versión). Queda en la bitácora con fecha, hora, IP y dispositivo. */
export async function aceptarReglasCoach(_: EstadoReglas, form: FormData): Promise<EstadoReglas> {
  const u = await requiereRol("coach");
  if (form.get("acepta_reglas") !== "on") return { error: "Marca la casilla para aceptar las Reglas." };
  const h = await headers();
  const { error } = await supabaseAdmin().from("aceptaciones_reglas_coach").upsert({
    usuario_id: u.id, version: VERSION_LEGAL, texto: TEXTO_ACEPTACION_COACH,
    ip: h.get("x-forwarded-for")?.split(",")[0] ?? null, dispositivo: h.get("user-agent")?.slice(0, 250) ?? null,
  }, { onConflict: "usuario_id,version", ignoreDuplicates: true });
  if (error) { console.error(error); return { error: "No se pudo guardar tu aceptación. Intenta de nuevo." }; }
  await auditar({ usuario_id: u.id, accion: "acepta_reglas_coach", tabla: "aceptaciones_reglas_coach", registro_id: u.id, despues: { version: VERSION_LEGAL } });
  revalidatePath("/coach-data");
  return undefined;
}
