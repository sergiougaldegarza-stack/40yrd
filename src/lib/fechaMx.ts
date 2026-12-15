/** Fecha de hoy en Ciudad de México (YYYY-MM-DD). */
export function hoyMx(ahora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(ahora);
}
