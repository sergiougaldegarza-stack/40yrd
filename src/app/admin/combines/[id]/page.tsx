import { notFound } from "next/navigation";
import { requiereRol } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Aviso, Encabezado, Estrellas } from "@/components/ui";
import { SELECT_CONSENTIMIENTO, enLinea, tieneConsentimiento } from "@/lib/consentimiento";
import { fecha } from "@/lib/formato";
import { cambiarPago, enviarAPublicacion, publicar } from "../../acciones";
import { EnlaceEvaluacion, FormCarga, FormInscribir } from "./Formularios";

const nombreEstado: Record<string, string> = { borrador: "Borrador", enviada: "Enviada", publicada: "Publicada" };
const colorCaptura: Record<string, string> = { LISTO: "text-excelente", "LISTO CON AVISOS": "text-normal", REVISAR: "text-bajo" };

export default async function DetalleCombine({ params, searchParams }: PageProps<"/admin/combines/[id]">) {
  const u = await requiereRol("admin_general", "admin_combine");
  const { id } = await params;
  const sp = await searchParams;
  const sb = supabaseAdmin();
  const { data: c } = await sb.from("combines").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();
  if (u.rol === "admin_combine" && c.admin_combine_id !== u.id) notFound();
  const [{ data: ins }, { data: evs }] = await Promise.all([
    sb.from("inscripciones").select(`id, folio_atleta, estado_pago, atletas(nombre_completo, numero_documento, posicion_principal, consentimiento_path, ${SELECT_CONSENTIMIENTO})`).eq("combine_id", id).order("folio_atleta"),
    sb.from("evaluaciones").select(`id, estado, estado_captura, alertas, puntuacion, estrellas, completa, folio_atleta, atletas(nombre_completo, consentimiento_path, ${SELECT_CONSENTIMIENTO})`).eq("combine_id", id).order("folio_atleta"),
  ]);
  const lista = evs ?? [];
  const enRevisar = lista.filter((e) => e.estado === "borrador" && e.estado_captura === "REVISAR").length;
  const borradores = lista.filter((e) => e.estado === "borrador").length;
  const enviadas = lista.filter((e) => e.estado === "enviada").length;
  type At = { nombre_completo: string; numero_documento?: string; posicion_principal?: string; consentimiento_path: string | null; consentimientos?: { tipo: string; revocado_en: string | null }[] | null };

  return (
    <>
      <Encabezado icono="combines" etiqueta="Combine" titulo={c.nombre} subtitulo={`${c.folio} · ${c.ciudad} · ${c.sede} · ${fecha(c.fecha)}`} />
      {sp.aviso === "revisar" && <div className="mb-4"><Aviso tipo="error">No se puede enviar: hay atletas en REVISAR. Corrígelos primero.</Aviso></div>}
      {sp.aviso === "enviadas" && <div className="mb-4"><Aviso tipo="ok">{sp.n === "1" ? "1 evaluación enviada" : `${sp.n} evaluaciones enviadas`} a publicación.</Aviso></div>}
      {sp.aviso === "publicadas" && <div className="mb-4"><Aviso tipo="ok">{sp.n === "1" ? "1 evaluación publicada" : `${sp.n} evaluaciones publicadas`}.</Aviso></div>}

      <section className="tarjeta mb-6 p-5">
        <h2 className="titulo mb-1 text-sm">1 · Inscritos ({ins?.length ?? 0})</h2>
        <p className="mb-3 text-xs text-suave">El atleta necesita su Pre-registro. El pago se anota a mano mientras no haya cobro en línea.</p>
        <FormInscribir combineId={id} />
        {(ins ?? []).length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-suave"><tr><th className="py-2">Folio</th><th>Atleta</th><th>Posición</th><th>Consentimiento</th><th>Pago</th></tr></thead>
              <tbody>
                {(ins ?? []).map((i) => {
                  const a = i.atletas as unknown as At;
                  return (
                    <tr key={i.id} className="border-t border-borde">
                      <td className="num py-2">{i.folio_atleta}</td><td>{a.nombre_completo}</td><td>{a.posicion_principal}</td>
                      <td className={tieneConsentimiento(a) ? "text-excelente" : "text-normal"}>{enLinea(a) ? "En línea" : a.consentimiento_path ? "Hoja física" : "Falta"}</td>
                      <td>
                        <form action={cambiarPago} className="flex gap-1">
                          <input type="hidden" name="inscripcion_id" value={i.id} />
                          <select name="pago" defaultValue={i.estado_pago} className="campo min-h-9 py-1 text-xs">{["Pendiente", "Por validar", "Pagado", "Reembolsado", "Perdido"].map((p) => <option key={p}>{p}</option>)}</select>
                          <button className="text-xs text-marca">Guardar</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="tarjeta mb-6 p-5">
        <h2 className="titulo mb-1 text-sm">2 · Plantilla de captura</h2>
        <p className="mb-3 text-xs text-suave">Descárgala con los inscritos, captúrala durante el evento y súbela al cierre. Puedes subirla varias veces: se reemplazan los Borradores.</p>
        <a href={`/admin/combines/${id}/plantilla`} className="btn btn-sec mb-4">⬇ Descargar plantilla con inscritos</a>
        <FormCarga combineId={id} />
      </section>

      <section className="tarjeta p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="titulo text-sm">3 · Evaluaciones ({lista.length})</h2>
          <div className="flex gap-2">
            {borradores > 0 && (
              <form action={enviarAPublicacion}><input type="hidden" name="combine_id" value={id} />
                <button className="btn btn-sec" disabled={enRevisar > 0} title={enRevisar ? "Hay atletas en REVISAR" : ""}>Enviar a publicación ({borradores})</button></form>
            )}
            {u.rol === "admin_general" && enviadas > 0 && (
              <form action={publicar}><input type="hidden" name="combine_id" value={id} />
                <button className="btn btn-marca">Publicar enviadas ({enviadas})</button></form>
            )}
          </div>
        </div>
        {enRevisar > 0 && <p className="mb-3 text-sm text-bajo">{enRevisar} atletas en REVISAR: ábrelos para corregir antes de enviar.</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-suave"><tr><th className="py-2">Folio</th><th>Atleta</th><th>Revisión</th><th>Estado</th><th className="text-right">Puntuación</th></tr></thead>
            <tbody>
              {lista.map((e) => {
                const a = e.atletas as unknown as At;
                return (
                  <tr key={e.id} className="border-t border-borde">
                    <td className="num py-2">{e.folio_atleta}</td>
                    <td><EnlaceEvaluacion id={e.id}>{a.nombre_completo}</EnlaceEvaluacion>{!tieneConsentimiento(a) && <span className="ml-2 text-xs text-normal">sin consentimiento</span>}</td>
                    <td className={`text-xs font-semibold ${colorCaptura[e.estado_captura ?? ""] ?? ""}`} title={(e.alertas ?? []).join("; ")}>{e.estado_captura}</td>
                    <td>{nombreEstado[e.estado]}</td>
                    <td className="num text-right">{e.completa ? <>{Number(e.puntuacion).toFixed(1)} <Estrellas n={e.estrellas} tam="text-xs" /></> : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
