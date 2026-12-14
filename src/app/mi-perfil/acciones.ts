"use server";
import { revalidatePath } from "next/cache";
import { requiereRol } from "@/lib/auth";
import { auditar } from "@/lib/auditoria";
import { POSICIONES } from "@/lib/scoring";
import { supabaseAdmin } from "@/lib/supabase/server";
import { recalcularAtleta } from "@/lib/evaluaciones";
import { validarLigaEquipo } from "@/lib/ligas";
import { normalizarHighlights } from "@/lib/highlights";

export type Estado = { error?: string; ok?: string } | undefined;

async function miAtleta(uid: string) {
  const { data } = await supabaseAdmin().from("atletas").select("*, evaluaciones(id)").eq("usuario_id", uid).single();
  return data;
}

/** El atleta cambia liga, categoría, equipo y posiciones cuando quiera (Módulo 3). */
export async function actualizarDeportivo(_: Estado, form: FormData): Promise<Estado> {
  const u = await requiereRol("atleta");
  const a = await miAtleta(u.id);
  if (!a) return { error: "No encontramos tu perfil." };
  const principal = String(form.get("posicion_principal"));
  const secundaria = String(form.get("posicion_secundaria") ?? "") || null;
  if (!(POSICIONES as readonly string[]).includes(principal)) return { error: "Posición no válida." };
  if (secundaria && (secundaria === principal || !(POSICIONES as readonly string[]).includes(secundaria))) return { error: "La posición secundaria debe ser distinta." };
  const ligaId = Number(form.get("liga_id")) || a.liga_id;
  const equipoId = Number(form.get("equipo_id")) || null;
  if (!equipoId) return { error: "Elige un equipo de la liga." };
  if (!(Number(form.get("categoria_id")) > 0)) return { error: "Elige tu categoría." };
  const errLiga = await validarLigaEquipo(supabaseAdmin(), ligaId, Number(form.get("categoria_id")) || null, equipoId);
  if (errLiga) return { error: errLiga };
  const cambios: Record<string, unknown> = {
    liga_id: ligaId,
    categoria_id: Number(form.get("categoria_id")) || null,
    equipo_id: equipoId,
    posicion_principal: principal, posicion_secundaria: secundaria,
  };
  // Nombre, documento y nacimiento solo antes del primer Combine
  if ((a.evaluaciones ?? []).length === 0) {
    const nombre = String(form.get("nombre_completo") ?? "").trim();
    const nac = String(form.get("fecha_nacimiento") ?? "");
    if (nombre) cambios.nombre_completo = nombre.slice(0, 150);
    if (/^\d{4}-\d{2}-\d{2}$/.test(nac)) cambios.fecha_nacimiento = nac;
  }
  const sb = supabaseAdmin();
  const { error } = await sb.from("atletas").update(cambios).eq("id", a.id);
  if (error) return { error: "No se pudo guardar." };
  // Cambio de posición: se recalculan las evaluaciones publicadas contra el nuevo estándar
  if (principal !== a.posicion_principal) {
    try { await recalcularPorPosicion(a.id, principal); }
    catch (e) { console.error(e); return { error: `Se guardó la posición, pero no se pudo recalcular la puntuación (${(e as Error).message}).` }; }
  }
  await auditar({ usuario_id: u.id, accion: "editar_perfil", tabla: "atletas", registro_id: a.id, antes: { liga_id: a.liga_id, categoria_id: a.categoria_id, equipo_id: a.equipo_id, posicion_principal: a.posicion_principal, posicion_secundaria: a.posicion_secundaria }, despues: cambios });
  revalidatePath("/", "layout");
  return { ok: "Cambios guardados." };
}

async function recalcularPorPosicion(atletaId: string, posicion: string) {
  await recalcularAtleta(supabaseAdmin(), atletaId, posicion);
}

export async function subirFoto(_: Estado, form: FormData): Promise<Estado> {
  const u = await requiereRol("atleta");
  const a = await miAtleta(u.id);
  const f = form.get("foto");
  if (!a || !(f instanceof File) || f.size === 0) return { error: "Elige una foto." };
  if (f.size > 5 * 1024 * 1024) return { error: "La foto pesa más de 5 MB." };
  if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return { error: "Usa una foto JPG, PNG o WEBP." };
  const ruta = `${a.id}/${Date.now()}.${f.type.split("/")[1]}`;
  const sb = supabaseAdmin();
  const { error } = await sb.storage.from("fotos").upload(ruta, f, { contentType: f.type });
  if (error) return { error: "No se pudo subir la foto." };
  await sb.from("atletas").update({ foto_path: ruta }).eq("id", a.id);
  await auditar({ usuario_id: u.id, accion: "cambiar_foto", tabla: "atletas", registro_id: a.id });
  revalidatePath("/", "layout");
  return { ok: "Foto actualizada." };
}

/** Un solo link de highlights; el atleta (o su tutor) lo agrega, cambia o quita cuando quiera. */
export async function guardarHighlights(_: Estado, form: FormData): Promise<Estado> {
  const u = await requiereRol("atleta");
  const a = await miAtleta(u.id);
  if (!a) return { error: "No encontramos tu perfil." };
  const hl = form.get("quitar") ? { url: null } : normalizarHighlights(form.get("highlights_url"));
  if ("error" in hl) return { error: hl.error };
  const { error } = await supabaseAdmin().from("atletas").update({ highlights_url: hl.url }).eq("id", a.id);
  if (error) return { error: "No se pudo guardar el link." };
  await auditar({ usuario_id: u.id, accion: hl.url ? "guardar_highlights" : "quitar_highlights", tabla: "atletas", registro_id: a.id });
  revalidatePath("/", "layout");
  return { ok: hl.url ? "Link de highlights guardado." : "Link de highlights quitado." };
}
