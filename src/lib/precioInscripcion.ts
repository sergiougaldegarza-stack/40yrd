/**
 * Reglas de la inscripción en línea (sin dependencias del servidor, para poder probarlas).
 * - Inscripciones abiertas solo si el Combine está publicado, marcado como abierto y antes del cierre.
 * - Cierre por omisión: 7 días antes del evento (Manual Operativo, Cap. 1). Nunca el mismo día.
 * - Descuento del equipo sede: solo si el atleta es del equipo sede Y su documento está en la lista
 *   previa que entregó el equipo (Checo 2026-12-14).
 */
export interface CombineVenta {
  fecha: string; // YYYY-MM-DD
  publicado: boolean;
  inscripciones_abiertas: boolean;
  inscripcion_cierra: string | null;
  precio: number | null;
  equipo_sede_id: number | null;
  descuento_sede_pct: number | null;
}

/** Fecha de hoy en Ciudad de México (YYYY-MM-DD). */
export function hoyMx(ahora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(ahora);
}

export function fechaCierre(c: Pick<CombineVenta, "fecha" | "inscripcion_cierra">) {
  if (c.inscripcion_cierra) return c.inscripcion_cierra < c.fecha ? c.inscripcion_cierra : restarDias(c.fecha, 1);
  return restarDias(c.fecha, 7);
}

export function restarDias(fecha: string, dias: number) {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - dias);
  return d.toISOString().slice(0, 10);
}

export function inscripcionAbierta(c: CombineVenta, hoy = hoyMx()) {
  return c.publicado && c.inscripciones_abiertas && !!c.precio && c.precio > 0 && hoy <= fechaCierre(c);
}

export function precioPara(c: CombineVenta, atleta: { equipo_id: number | null }, enListaSede: boolean) {
  const base = Number(c.precio ?? 0);
  const esSede = !!c.equipo_sede_id && atleta.equipo_id === c.equipo_sede_id && enListaSede;
  if (!esSede) return { monto: redondear(base), descuento: false };
  const pct = Number(c.descuento_sede_pct ?? 0);
  return { monto: redondear(base * (1 - pct / 100)), descuento: pct > 0 };
}

const redondear = (n: number) => Math.round(n * 100) / 100;

/** Lee la lista del equipo sede pegada por el Admin: un jugador por renglón, "CURP" o "CURP, Nombre". */
export function leerListaSede(texto: string) {
  const vistos = new Map<string, string | null>();
  for (const renglon of texto.split(/\r?\n/)) {
    const [doc, ...resto] = renglon.split(/[,;\t]/);
    const d = (doc ?? "").trim().toUpperCase().replace(/\s+/g, "");
    if (!/^[A-Z0-9]{6,30}$/.test(d)) continue;
    vistos.set(d, resto.join(" ").trim() || vistos.get(d) || null);
  }
  return [...vistos].map(([numero_documento, nombre]) => ({ numero_documento, nombre }));
}
