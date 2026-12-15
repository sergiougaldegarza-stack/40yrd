import "server-only";

/** Datos de la cuenta para transferencia directa. Los pega Checo en Vercel; nunca van en el código ni en la base. */
export function datosTransferencia() {
  const banco = (process.env.TRANSF_BANCO ?? "").trim();
  const titular = (process.env.TRANSF_TITULAR ?? "").trim();
  const clabe = (process.env.TRANSF_CLABE ?? "").replace(/\s/g, "");
  return banco && titular && clabe ? { banco, titular, clabe } : null;
}
export const transferenciaConfigurada = () => datosTransferencia() !== null;

/** Horas que se aparta el lugar mientras el atleta sube su comprobante. */
export const HORAS_APARTADO = 48;

/** Concepto que debe escribir en la transferencia: folio de inscripción, p. ej. QRO-2027-014. */
export const conceptoTransferencia = (folioCombine: string, folioAtleta: number) => `${folioCombine}-${String(folioAtleta).padStart(3, "0")}`;
