import { NextResponse, type NextRequest } from "next/server";
import { entrarConEnlaceStaff } from "@/lib/fieldRecord";
import { auditar } from "@/lib/auditoria";
import { frenoActivo } from "@/lib/freno";

/** Enlace o QR del staff: deja el celular conectado al Field Record del día, sin teclear la clave ni usar usuario. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const aField = new URL("/field", req.url);
  if (await frenoActivo("field_clave_fallida", 10, 15)) return NextResponse.redirect(aField);
  const acceso = await entrarConEnlaceStaff(decodeURIComponent(token));
  if (!acceso) {
    await auditar({ accion: "field_clave_fallida", tabla: "combines", resultado: "enlace" });
    aField.searchParams.set("enlace", "vencido");
  }
  return NextResponse.redirect(aField);
}
