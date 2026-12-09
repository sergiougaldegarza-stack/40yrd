import "server-only";
import type { supabaseAdmin } from "./supabase/server";

/** La categoría y el equipo deben pertenecer a la liga elegida (Checo 2026-12-09). */
export async function validarLigaEquipo(sb: ReturnType<typeof supabaseAdmin>, ligaId: number, categoriaId: number | null, equipoId: number | null): Promise<string | null> {
  if (categoriaId) {
    const { data } = await sb.from("categorias").select("liga_id").eq("id", categoriaId).maybeSingle();
    if (!data || data.liga_id !== ligaId) return "La categoría no pertenece a la liga elegida.";
  }
  if (equipoId) {
    const { data } = await sb.from("equipos").select("liga_id").eq("id", equipoId).maybeSingle();
    if (!data || data.liga_id !== ligaId) return "El equipo no pertenece a la liga elegida.";
  }
  return null;
}
