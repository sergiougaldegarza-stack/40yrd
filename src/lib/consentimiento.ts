/** Consentimiento (Checo 2026-12-10): basta el que se acepta en línea con la casilla del Pre-registro.
 *  La hoja física firmada queda opcional, como respaldo que el Admin puede subir. */
export const SELECT_CONSENTIMIENTO = "consentimientos(tipo, revocado_en)";
type ConConsentimiento = { consentimiento_path?: string | null; consentimientos?: { tipo: string; revocado_en: string | null }[] | null };

export function enLinea(a: ConConsentimiento) {
  return (a.consentimientos ?? []).some((c) => c.tipo === "aviso_privacidad" && !c.revocado_en);
}
export function tieneConsentimiento(a: ConConsentimiento) {
  return enLinea(a) || !!a.consentimiento_path;
}
