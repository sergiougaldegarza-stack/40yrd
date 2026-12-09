import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/** Cliente con la sesión del usuario: respeta la seguridad por renglón. */
export async function supabaseServidor() {
  const store = await cookies();
  return createServerClient(URL, KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Desde un Server Component no se pueden escribir cookies; el proxy las renueva.
        }
      },
    },
  });
}

/** Cliente público sin sesión (vistas públicas). */
export function supabasePublico() {
  return createSupabaseClient(URL, KEY, { auth: { persistSession: false } });
}

/**
 * Cliente con la llave secreta: SOLO en el servidor y SOLO después de validar
 * el rol del usuario con `requiereRol`. Salta la seguridad por renglón.
 */
export function supabaseAdmin() {
  return createSupabaseClient(URL, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
