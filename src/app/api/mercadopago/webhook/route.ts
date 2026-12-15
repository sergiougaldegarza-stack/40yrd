import { NextResponse, type NextRequest } from "next/server";
import { firmaValida, mpConfigurado, procesarOrden } from "@/lib/mercadoPago";

/**
 * Aviso (webhook) de Mercado Pago, evento "Order". Solo dice "cambió la order X": el estado real se consulta
 * siempre en Mercado Pago antes de marcar la inscripción como Pagada.
 */
export async function POST(req: NextRequest) {
  if (!mpConfigurado()) return NextResponse.json({ ok: false }, { status: 503 });
  const q = req.nextUrl.searchParams;
  let cuerpo: { type?: string; topic?: string; data?: { id?: string | number } } = {};
  try { cuerpo = await req.json(); } catch { /* algunos avisos llegan sin cuerpo */ }
  const tipo = q.get("type") ?? q.get("topic") ?? cuerpo.type ?? cuerpo.topic;
  const dataId = q.get("data.id") ?? q.get("id") ?? (cuerpo.data?.id != null ? String(cuerpo.data.id) : null);
  if (tipo !== "order" || !dataId) return NextResponse.json({ ok: true, ignorado: true });
  if (!firmaValida(req.headers.get("x-signature"), req.headers.get("x-request-id"), dataId)) {
    return NextResponse.json({ ok: false, error: "firma" }, { status: 401 });
  }
  try {
    const r = await procesarOrden(dataId);
    return NextResponse.json({ ok: true, estado: r.estado });
  } catch (e) {
    console.error("webhook MP", e);
    // 500 hace que Mercado Pago reintente más tarde.
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
