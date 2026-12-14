"use server";
import { redirect } from "next/navigation";
import { accesoField, entrarConCodigo, guardarEstacion } from "@/lib/fieldRecord";
import type { EnvioEstacion } from "@/lib/fieldEstaciones";

export async function entrarField(_: { error?: string } | undefined, form: FormData) {
  const codigo = String(form.get("codigo") ?? "").trim().toUpperCase();
  await new Promise((r) => setTimeout(r, 400)); // frena intentos al azar
  if (!/^[A-Z0-9]{6}$/.test(codigo) || !(await entrarConCodigo(codigo))) return { error: "Código no válido o no es de hoy. Pídelo al Admin del Combine." };
  redirect("/field");
}

/** Envío de una estación. Devuelve error de validación; si falla la red, la tableta lo guarda y reintenta. */
export async function enviarEstacion(estacion: string, atletaId: string, env: EnvioEstacion): Promise<{ error?: string; ok?: true; sinAcceso?: true }> {
  const acceso = await accesoField();
  if (!acceso) return { error: "El código del día ya no es válido. Vuelve a entrar con el código nuevo.", sinAcceso: true };
  return guardarEstacion(acceso, estacion, atletaId, env);
}
