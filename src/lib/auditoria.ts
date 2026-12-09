import "server-only";
import { headers } from "next/headers";
import { supabaseAdmin } from "./supabase/server";

export async function auditar(e: {
  usuario_id?: string | null; accion: string; tabla?: string; registro_id?: string;
  antes?: unknown; despues?: unknown; motivo?: string; resultado?: string;
}) {
  const h = await headers();
  await supabaseAdmin().from("auditoria").insert({
    ...e,
    ip: h.get("x-forwarded-for")?.split(",")[0] ?? null,
    dispositivo: h.get("user-agent")?.slice(0, 250) ?? null,
  });
}
