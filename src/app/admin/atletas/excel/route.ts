import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { usuarioActual, esAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { SELECT_CONSENTIMIENTO, enLinea, tieneConsentimiento } from "@/lib/consentimiento";

type Nombre = { nombre: string } | null;

/** Lista de Pre-registros en Excel para recibir a los atletas el día del Combine (Checo 2026-12-10).
 *  Respeta la búsqueda y el filtro de la pantalla. CURP/pasaporte y fecha de nacimiento completa
 *  solo van en el archivo del Admin General; el Admin Combine recibe solo el año de nacimiento. */
export async function GET(req: Request) {
  const u = await usuarioActual();
  if (!esAdmin(u) || u?.estado !== "activo") return new NextResponse("No autorizado", { status: 403 });
  const general = u.rol === "admin_general";
  const sp = new URL(req.url).searchParams;
  const buscar = String(sp.get("q") ?? "").trim();
  const filtro = String(sp.get("filtro") ?? "");

  const sb = supabaseAdmin();
  let q = sb.from("atletas")
    .select(`nombre_completo, tipo_documento, numero_documento, fecha_nacimiento, pais, ciudad, posicion_principal, posicion_secundaria, correo, tipo_correo, tutor_nombre, tutor_relacion, activo, consentimiento_path, creado_en, ligas(nombre), categorias(nombre), equipos(nombre), evaluaciones(estado), ${SELECT_CONSENTIMIENTO}`)
    .order("nombre_completo");
  if (buscar) q = q.or(`nombre_completo.ilike.%${buscar.replace(/[%,()]/g, "")}%,numero_documento.ilike.%${buscar.replace(/[%,()]/g, "").toUpperCase()}%`);
  const { data, error } = await q;
  if (error) return new NextResponse("No se pudo generar la lista", { status: 500 });
  let lista = data ?? [];
  const completo = (a: (typeof lista)[number]) => tieneConsentimiento(a) && ((a.evaluaciones ?? []) as { estado: string }[]).some((e) => e.estado === "publicada");
  if (filtro === "sin_combine") lista = lista.filter((a) => (a.evaluaciones ?? []).length === 0);
  if (filtro === "completos") lista = lista.filter(completo);

  const wb = new ExcelJS.Workbook();
  wb.creator = "40 YRD";
  const ws = wb.addWorksheet("Pre-registros", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "N.º", key: "n", width: 6 },
    { header: "Nombre completo", key: "nombre", width: 32 },
    ...(general ? [{ header: "CURP / Pasaporte", key: "doc", width: 22 }, { header: "Fecha de nacimiento", key: "nac", width: 14 }] : [{ header: "Año de nacimiento", key: "nac", width: 12 }]),
    { header: "Posición", key: "pos", width: 12 },
    { header: "Posición secundaria", key: "pos2", width: 12 },
    { header: "Liga", key: "liga", width: 12 },
    { header: "Categoría", key: "cat", width: 16 },
    { header: "Equipo", key: "equipo", width: 26 },
    { header: "Ciudad", key: "ciudad", width: 16 },
    { header: "País", key: "pais", width: 6 },
    { header: "Correo de contacto", key: "correo", width: 30 },
    { header: "De quién es el correo", key: "tipo_correo", width: 12 },
    { header: "Padre, madre o tutor", key: "tutor", width: 28 },
    { header: "Relación", key: "relacion", width: 10 },
    { header: "Consentimiento aceptado", key: "consentimiento", width: 13 },
    { header: "Hoja física (opcional)", key: "hoja", width: 11 },
    { header: "Estado", key: "estado", width: 12 },
    { header: "Pre-registro", key: "creado", width: 12 },
    { header: "Asistencia ✓", key: "asistencia", width: 11 },
    { header: "Observaciones", key: "obs", width: 28 },
  ];
  lista.forEach((a, i) => {
    ws.addRow({
      n: i + 1,
      nombre: a.nombre_completo + (a.activo ? "" : " (desactivado)"),
      ...(general ? { doc: a.numero_documento, nac: a.fecha_nacimiento } : { nac: Number(String(a.fecha_nacimiento).slice(0, 4)) }),
      pos: a.posicion_principal, pos2: a.posicion_secundaria ?? "",
      liga: (a.ligas as unknown as Nombre)?.nombre ?? "", cat: (a.categorias as unknown as Nombre)?.nombre ?? "", equipo: (a.equipos as unknown as Nombre)?.nombre ?? "",
      ciudad: a.ciudad ?? "", pais: a.pais, correo: a.correo, tipo_correo: a.tipo_correo,
      tutor: a.tutor_nombre ?? "", relacion: a.tutor_relacion ?? "",
      consentimiento: enLinea(a) ? "Sí" : "No", hoja: a.consentimiento_path ? "Sí" : "No",
      estado: completo(a) ? "Completo" : "Pre-registro",
      creado: String(a.creado_en).slice(0, 10), asistencia: "", obs: "",
    });
  });
  const cab = ws.getRow(1);
  cab.font = { bold: true, color: { argb: "FFFFFFFF" } };
  cab.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
  cab.alignment = { vertical: "middle", wrapText: true };
  cab.height = 30;
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columns.length } };
  ws.eachRow((r, i) => { if (i > 1) r.eachCell({ includeEmpty: true }, (c) => { c.border = { bottom: { style: "thin", color: { argb: "FFD0D5DD" } } }; }); });
  ws.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

  const buf = await wb.xlsx.writeBuffer();
  const hoy = new Date().toISOString().slice(0, 10);
  const nombre = `pre-registros_${filtro || "todos"}_${hoy}.xlsx`;
  return new NextResponse(new Uint8Array(buf as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nombre}"`,
    },
  });
}
