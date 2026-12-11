import QRCode from "qrcode";

/** QR en PNG del folio de inscripción (para el correo de confirmación). Solo codifica el folio, sin datos personales. */
export async function GET(_: Request, { params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const texto = decodeURIComponent(codigo).toUpperCase();
  if (!/^[A-Z0-9-]{1,40}$/.test(texto)) return new Response("Código inválido", { status: 400 });
  const png = await QRCode.toBuffer(texto, { width: 260, margin: 1, errorCorrectionLevel: "M" });
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=31536000, immutable" } });
}
