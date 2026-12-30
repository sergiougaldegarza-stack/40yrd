import { supabaseAdmin } from "@/lib/supabase/server";

/** Solo en vista previa: revisa que las tablas de Football IQ existan con sus columnas (sin datos). */
export async function GET() {
  if (process.env.VERCEL_ENV === "production") return new Response(null, { status: 404 });
  const db = supabaseAdmin();
  const cols: Record<string, string> = {
    fiq_avance: "usuario_id, posicion, hechas, usadas, actualizado_en",
    fiq_niveles: "usuario_id, posicion, nivel, acreditado, acreditado_en, traido_del_aparato, mejor, puntos, intentos",
    fiq_intentos: "id, usuario_id, posicion, nivel, preguntas, creado_en, terminado_en, aciertos, rapidez, puntos",
  };
  const r: Record<string, string> = {};
  for (const [t, c] of Object.entries(cols)) { const { error } = await db.from(t).select(c).limit(0); r[t] = error ? error.message : "ok"; }
  return Response.json(r);
}
