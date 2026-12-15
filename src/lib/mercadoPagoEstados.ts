/** Funciones puras del pago con Mercado Pago (Orders API), sin dependencias del servidor. */

/** Días enteros desde ahora hasta el fin del día de cierre en CDMX (mínimo 1), para vigencias ISO 8601 (P3D). */
export function diasHastaCierre(cierra: string, ahora = Date.now()) {
  const fin = new Date(`${cierra}T23:59:59-06:00`).getTime();
  return Math.max(1, Math.ceil((fin - ahora) / 86_400_000));
}

/** Estado de la order de MP → estado que usamos (approved, pending, in_process, rejected, cancelado, refunded). */
export function estadoDeOrden(status: string) {
  if (status === "processed") return "approved"; // incluye partially_refunded: la inscripción sigue pagada
  if (status === "refunded" || status === "charged_back") return "refunded";
  if (status === "failed") return "rejected";
  if (status === "canceled" || status === "expired") return "cancelado";
  if (status === "processing") return "in_process";
  return "pending"; // created, action_required (p. ej. esperando el pago en OXXO o transferencia)
}
