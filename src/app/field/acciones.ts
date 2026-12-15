"use server";
import { redirect } from "next/navigation";
import { CLAVE_VALIDA, accesoField, entrarConCodigo, guardarEstacion, normalizarClave } from "@/lib/fieldRecord";
import type { EnvioEstacion } from "@/lib/fieldEstaciones";

export async function entrarField(_: { error?: string } | undefined, form: FormData) {
  const codigo = normalizarClave(String(form.get("codigo") ?? ""));
  await new Promise((r) => setTimeout(r, 400)); // frena intentos al azar
  if (!CLAVE_VALIDA.test(codigo) || !(await entrarConCodigo(codigo))) return { error: "Clave no válida o no es de hoy. Pídela al Admin del Combine." };
  redirect("/field");
}

/** Envío de una estación. Devuelve error de validación; si falla la red, la tableta lo guarda y reintenta. */
export async function enviarEstacion(estacion: string, atletaId: string, env: EnvioEstacion): Promise<{ error?: string; ok?: true; sinAcceso?: true }> {
  const acceso = await accesoField();
  if (!acceso) return { error: "El código del día ya no es válido. Vuelve a entrar con el código nuevo.", sinAcceso: true };
  return guardarEstacion(acceso, estacion, atletaId, env);
}
