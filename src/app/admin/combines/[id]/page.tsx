import { notFound } from "next/navigation";
import { requiereRol } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Aviso, Encabezado, Estrellas } from "@/components/ui";
import { SELECT_CONSENTIMIENTO, enLinea, tieneConsentimiento } from "@/lib/consentimiento";
import { fecha } from "@/lib/formato";
import { cambiarPago, configurarFieldRecord, enviarAPublicacion, reenviarConfirmacion, enviarDrills, publicar, publicarDrills } from "../../acciones";
import { EstrellasDrills } from "@/components/EstrellasDrills";
import { EnlaceEvaluacion, FormCarga, FormDrills, FormInscribir } from "./Formularios";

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
  const [{ data: ins }, { data: evs }, { data: drs }] = await Promise.all([
    sb.from("inscripciones").select(`id, folio_atleta, estado_pago, confirmacion_enviada_en, atletas(nombre_completo, numero_documento, posicion_principal, consentimiento_path, ${SELECT_CONSENTIMIENTO})`).eq("combine_id", id).order("folio_atleta"),
    sb.from("evaluaciones").select(`id, estado, estado_captura, alertas, puntuacion, estrellas, completa, folio_atleta, atletas(nombre_completo, consentimiento_path, ${SELECT_CONSENTIMIENTO})`).eq("combine_id", id).order("folio_atleta"),
    sb.from("drills_evaluaciones").select("id, folio_atleta, grupo, drills_total, drills_marcados, promedio, estrellas, estado, atletas(nombre_completo)").eq("combine_id", id).order("folio_atleta"),
  ]);
  const drills = drs ?? [];
  const drillsBorrador = drills.filter((d) => d.estado === "borrador").length;
  const drillsEnviados = drills.filter((d) => d.estado === "enviada").length;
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
      {sp.aviso === "drills_enviados" && <div className="mb-4"><Aviso tipo="ok">Position Drills: {sp.n === "1" ? "1 atleta enviado" : `${sp.n} atletas enviados`} a publicación.</Aviso></div>}
      {sp.aviso === "drills_publicados" && <div className="mb-4"><Aviso tipo="ok">Position Drills: {sp.n === "1" ? "1 atleta publicado" : `${sp.n} atletas publicados`}.</Aviso></div>}
      {sp.aviso === "publicadas" && <div className="mb-4"><Aviso tipo="ok">{sp.n === "1" ? "1 evaluación publicada" : `${sp.n} evaluaciones publicadas`}.</Aviso></div>}

      <section className="tarjeta mb-6 p-5">
        <h2 className="titulo mb-1 text-sm">1 · Inscritos ({ins?.length ?? 0})</h2>
        <p className="mb-3 text-xs text-suave">El atleta necesita su Pre-registro. El pago se anota a mano mientras no haya cobro en línea.</p>
        <FormInscribir combineId={id} />
        {(ins ?? []).length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-suave"><tr><th className="py-2">Folio</th><th>Atleta</th><th>Posición</th><th>Consentimiento</th><th>Pago</th><th>Confirmación</th></tr></thead>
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
                      <td>
                        {i.estado_pago === "Pagado" ? (
                          <form action={reenviarConfirmacion} className="flex items-center gap-2 text-xs">
                            <input type="hidden" name="inscripcion_id" value={i.id} />
                            <span className={i.confirmacion_enviada_en ? "text-excelente" : "text-normal"}>{i.confirmacion_enviada_en ? `✉ Enviada ${fecha(i.confirmacion_enviada_en)}` : "Sin enviar"}</span>
                            <button className="text-marca">{i.confirmacion_enviada_en ? "Reenviar confirmación" : "Enviar confirmación"}</button>
                          </form>
                        ) : <span className="text-xs text-suave">Al marcar Pagado</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="tarjeta mb-6 p-5" style={{ borderTop: "3px solid var(--color-marca)" }}>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h2 className="titulo text-sm">Field Record · captura en sitio</h2>
          {c.field_record && <span className="chip">Activo · resultados en vivo</span>}
        </div>
        <p className="mb-3 text-xs text-suave">Cada estación captura en su tableta (lista, Captura 1, Captura 2, Enviar) y el resultado se ve al momento en la app. Puedes corregir en Evaluaciones mientras tanto. Al Publicar se cierra y ya no se modifica nada. Las tabletas entran en <b>40yrd.mx/field</b> con el código del día.</p>
        {c.field_record && c.field_codigo ? (
          <div className="flex flex-wrap items-center gap-4">
            <div><p className="text-xs text-suave">Código del día ({fecha(c.field_codigo_fecha)})</p><p className="num titulo text-4xl tracking-[0.3em] text-marca">{c.field_codigo}</p></div>
            <form action={configurarFieldRecord}><input type="hidden" name="combine_id" value={id} /><input type="hidden" name="accion" value="codigo" /><button className="btn btn-sec">Generar código nuevo</button></form>
            <form action={configurarFieldRecord}><input type="hidden" name="combine_id" value={id} /><input type="hidden" name="accion" value="apagar" /><button className="btn text-bajo">Apagar Field Record</button></form>
          </div>
        ) : (
          <form action={configurarFieldRecord}><input type="hidden" name="combine_id" value={id} /><input type="hidden" name="accion" value="codigo" /><button className="btn btn-marca">Activar Field Record y generar código del día</button></form>
        )}
        <p className="mt-2 text-xs text-suave">Generar un código nuevo desconecta las tabletas con el anterior. Apagar oculta lo capturado que aún no se publica.</p>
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

      <section className="tarjeta mt-6 p-5" style={{ borderTop: "3px solid var(--color-marca)" }}>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h2 className="titulo text-sm">4 · Position Drills ({drills.length})</h2>
          <div className="flex gap-2">
            {drillsBorrador > 0 && (
              <form action={enviarDrills}><input type="hidden" name="combine_id" value={id} />
                <button className="btn btn-sec">Enviar a publicación ({drillsBorrador})</button></form>
            )}
            {u.rol === "admin_general" && drillsEnviados > 0 && (
              <form action={publicarDrills}><input type="hidden" name="combine_id" value={id} />
                <button className="btn btn-marca">Publicar enviados ({drillsEnviados})</button></form>
            )}
          </div>
        </div>
        <p className="mb-3 text-xs text-suave">Descarga el formato con los inscritos (cada uno sale en la hoja de su posición), entrégalo a los coaches de posición y cárgalo lleno. Si hay errores no se guarda nada y se indica la hoja y el renglón. Es aparte de la puntuación del Combine: no cuenta en estrellas generales ni rankings.</p>
        <a href={`/admin/combines/${id}/drills`} className="btn btn-sec mb-4">⬇ Descargar formato de Position Drills</a>
        <FormDrills combineId={id} />
        {drills.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-suave"><tr><th className="py-2">Folio</th><th>Atleta</th><th>Hoja</th><th>Drills</th><th>Estado</th><th className="text-right">Promedio</th></tr></thead>
              <tbody>
                {drills.map((d) => (
                  <tr key={d.id} className="border-t border-borde">
                    <td className="num py-2">{d.folio_atleta}</td>
                    <td>{(d.atletas as unknown as { nombre_completo: string }).nombre_completo}</td>
                    <td>{d.grupo}</td>
                    <td className={d.drills_marcados < d.drills_total ? "text-normal" : "text-excelente"}>{d.drills_marcados} de {d.drills_total}</td>
                    <td>{nombreEstado[d.estado]}</td>
                    <td className="num text-right">{d.promedio != null ? <>{Number(d.promedio).toFixed(1)} <EstrellasDrills valor={d.estrellas} className="text-xs" /></> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
