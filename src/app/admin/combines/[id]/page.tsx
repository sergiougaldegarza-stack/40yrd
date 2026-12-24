import { notFound } from "next/navigation";
import { requiereRol } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Aviso, Encabezado, Estrellas } from "@/components/ui";
import { SELECT_CONSENTIMIENTO, enLinea, tieneConsentimiento } from "@/lib/consentimiento";
import { fecha } from "@/lib/formato";
import { cambiarPago, enviarAPublicacion, reenviarConfirmacion, enviarDrills, publicar, publicarDrills } from "../../acciones";
import { EstrellasDrills } from "@/components/EstrellasDrills";
import { FormFieldRecord } from "./FormFieldRecord";
import { EditorGrupos } from "./EditorGrupos";
import { claveDebil, rutaEnlaceStaff, sugerirClave } from "@/lib/fieldRecord";
import { hoyMx } from "@/lib/fechaMx";
import { EnlaceEvaluacion, FormCarga, FormDrills, FormInscribir } from "./Formularios";
import { FormPagoEnLinea } from "./FormPagoEnLinea";
import { FormAvisoCombine } from "./FormAvisoCombine";
import { destinatariosAviso } from "@/lib/correoAvisoCombine";
import { fechaCierre } from "@/lib/precioInscripcion";
import { mpConfigurado } from "@/lib/mercadoPago";
import { CeldaPlayera, SeccionPlayeras, type InsPlayera } from "./Playeras";
import { guiaPlayeras } from "@/lib/inscripcionEnLinea";
import { TALLAS, type Talla } from "@/lib/playeras";

const dinero = (n: number | null | undefined) => n == null ? "—" : new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(n));
const nombreMetodo: Record<string, string> = { credit_card: "Tarjeta crédito", debit_card: "Tarjeta débito", ticket: "Efectivo (OXXO/tienda)", bank_transfer: "Transferencia SPEI", account_money: "Saldo Mercado Pago" };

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
  const [{ data: ins }, { data: evs }, { data: drs }, { data: pos }] = await Promise.all([
    sb.from("inscripciones").select(`id, folio_atleta, estado_pago, grupo, confirmacion_enviada_en, precio_aplicado, descuento_sede, metodo_pago, apartado_hasta, comprobante_path, comprobante_en, talla_playera, talla_entregada, pagos(estado, metodo, monto, actualizado_en), atletas(nombre_completo, numero_documento, equipo_id, posicion_principal, consentimiento_path, ${SELECT_CONSENTIMIENTO})`).eq("combine_id", id).order("folio_atleta"),
    sb.from("evaluaciones").select(`id, estado, estado_captura, alertas, puntuacion, estrellas, completa, folio_atleta, atletas(nombre_completo, consentimiento_path, ${SELECT_CONSENTIMIENTO})`).eq("combine_id", id).order("folio_atleta"),
    sb.from("drills_evaluaciones").select("id, folio_atleta, grupo, drills_total, drills_marcados, promedio, estrellas, estado, atletas(nombre_completo)").eq("combine_id", id).order("folio_atleta"),
    sb.from("posiciones").select("codigo").order("orden"),
  ]);
  const esGeneral = u.rol === "admin_general";
  const [{ data: listaSede }, { data: equipos }] = esGeneral
    ? await Promise.all([
        sb.from("combine_lista_sede").select("numero_documento, nombre").eq("combine_id", id).order("creado_en"),
        sb.from("equipos").select("id, nombre, ligas(nombre)").eq("aprobado", true).order("nombre"),
      ])
    : [{ data: [] }, { data: [] }];
  // Playeras: stock que sobró en Combines anteriores (compradas − entregadas) y guía de medidas.
  const [{ data: otros }, guia] = await Promise.all([
    sb.from("combines").select("id, playeras_compradas, inscripciones(talla_entregada)").neq("id", id).lt("fecha", c.fecha),
    guiaPlayeras(),
  ]);
  const stockAnterior = Object.fromEntries(TALLAS.map((t) => [t, 0])) as Record<Talla, number>;
  for (const o of otros ?? []) {
    const comp = (o.playeras_compradas ?? {}) as Partial<Record<Talla, number>>;
    for (const t of TALLAS) stockAnterior[t] += Number(comp[t] ?? 0);
    for (const e of (o.inscripciones ?? []) as { talla_entregada: Talla | null }[]) if (e.talla_entregada) stockAnterior[e.talla_entregada]--;
  }
  const insPlayera: InsPlayera[] = (ins ?? []).map((i) => ({ id: i.id, estado_pago: i.estado_pago, talla_playera: i.talla_playera, talla_entregada: i.talla_entregada, posicion: (i.atletas as unknown as { posicion_principal?: string }).posicion_principal ?? "" }));
  const enLista = new Set((listaSede ?? []).map((l) => l.numero_documento));
  const avisoLista = esGeneral && !c.aviso_enviado_en ? (await destinatariosAviso(id)).lista : [];
  type Pg = { estado: string; metodo: string | null; monto: number | null; actualizado_en: string };
  const ultimoPago = (p: Pg[] | null) => (p ?? []).filter((x) => x.estado !== "creado").sort((a, b) => b.actualizado_en.localeCompare(a.actualizado_en))[0];
  const pagadas = (ins ?? []).filter((i) => i.estado_pago === "Pagado");
  const cobrado = pagadas.reduce((s, i) => s + Number(i.precio_aplicado ?? 0), 0);
  const conDescuento = (ins ?? []).filter((i) => i.descuento_sede);
  // Comprobantes de transferencia (bucket privado): enlaces temporales de 10 minutos.
  const conComprobante = (ins ?? []).filter((i) => i.comprobante_path);
  const urlsComprobante = new Map<string, string>();
  if (conComprobante.length) {
    const { data: firmadas } = await sb.storage.from("comprobantes").createSignedUrls(conComprobante.map((i) => i.comprobante_path!), 600);
    (firmadas ?? []).forEach((f, k) => f.signedUrl && urlsComprobante.set(conComprobante[k].id, f.signedUrl));
  }
  const porValidar = (ins ?? []).filter((i) => i.estado_pago === "Por validar");
  const ahoraIso = new Date().toISOString();
  const drills = drs ?? [];
  const drillsBorrador = drills.filter((d) => d.estado === "borrador").length;
  const drillsEnviados = drills.filter((d) => d.estado === "enviada").length;
  const lista = evs ?? [];
  const enRevisar = lista.filter((e) => e.estado === "borrador" && e.estado_captura === "REVISAR").length;
  const borradores = lista.filter((e) => e.estado === "borrador").length;
  const enviadas = lista.filter((e) => e.estado === "enviada").length;
  type At = { nombre_completo: string; numero_documento?: string; equipo_id?: number | null; posicion_principal?: string; consentimiento_path: string | null; consentimientos?: { tipo: string; revocado_en: string | null }[] | null };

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
        <p className="mb-3 text-xs text-suave">El atleta necesita su Pre-registro. Los pagos con Mercado Pago se marcan solos como Pagado. Las transferencias directas llegan con su comprobante para que las confirmes aquí.</p>
        {porValidar.length > 0 && (
          <div className="mb-4 rounded-xl border border-normal/50 bg-normal/10 p-4">
            <h3 className="mb-2 text-sm font-bold">🧾 Pagos por validar · transferencia y OXXO ({porValidar.length})</h3>
            <p className="mb-2 text-xs text-suave">Transferencia: revisa que el depósito esté en tu cuenta por el monto exacto y con el folio como concepto. OXXO: revisa el pago en tu panel de Mercado Pago (si ya se acreditó, se marca Pagado solo). Al confirmar, sale el correo de confirmación.</p>
            {porValidar.map((i) => {
              const a = i.atletas as unknown as At;
              return (
                <div key={i.id} className="flex flex-wrap items-center gap-3 border-t border-borde py-2 text-sm first:border-0">
                  <span className="num whitespace-nowrap">{c.folio}-{String(i.folio_atleta).padStart(3, "0")}</span>
                  <span className="min-w-40 flex-1">{a.nombre_completo}</span>
                  <span className="num">{dinero(i.precio_aplicado)}</span>
                  <span className="chip">{i.metodo_pago === "mercadopago" ? "OXXO · ticket" : "Transferencia"}</span>
                  <span className="text-xs text-suave">{i.comprobante_en ? `Subido ${fecha(i.comprobante_en)}` : ""}</span>
                  {urlsComprobante.get(i.id) && <a href={urlsComprobante.get(i.id)} target="_blank" rel="noreferrer" className="text-marca">Ver comprobante</a>}
                  <form action={cambiarPago}><input type="hidden" name="inscripcion_id" value={i.id} /><input type="hidden" name="pago" value="Pagado" /><button className="btn btn-marca min-h-8 px-3 py-1 text-xs">✓ Confirmar pago</button></form>
                  <form action={cambiarPago}><input type="hidden" name="inscripcion_id" value={i.id} /><input type="hidden" name="pago" value="Pendiente" /><button className="text-xs text-bajo">Rechazar</button></form>
                </div>
              );
            })}
          </div>
        )}
        <FormInscribir combineId={id} />
        {(ins ?? []).length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-suave"><tr><th className="py-2">Folio</th><th>Atleta</th><th>Posición</th><th>Consentimiento</th><th>Precio</th><th>Pago</th><th>Playera</th><th>Confirmación</th></tr></thead>
              <tbody>
                {(ins ?? []).map((i) => {
                  const a = i.atletas as unknown as At;
                  return (
                    <tr key={i.id} className="border-t border-borde">
                      <td className="num py-2">{i.folio_atleta}</td><td>{a.nombre_completo}</td><td>{a.posicion_principal}</td>
                      <td className={tieneConsentimiento(a) ? "text-excelente" : "text-normal"}>{enLinea(a) ? "En línea" : a.consentimiento_path ? "Hoja física" : "Falta"}</td>
                      <td className="text-xs">
                        <span className="num">{dinero(i.precio_aplicado)}</span>{i.descuento_sede && <span className="chip ml-1">Sede</span>}
                        {(() => { const p = ultimoPago(i.pagos as Pg[]); return p ? <span className="block text-suave">MP · {nombreMetodo[p.metodo ?? ""] ?? p.metodo} · {p.estado === "approved" ? "aprobado" : p.estado === "pending" ? "pendiente" : p.estado}</span> : null; })()}
                        {i.metodo_pago === "mercadopago" && urlsComprobante.get(i.id) && <span className="block"><a href={urlsComprobante.get(i.id)} target="_blank" rel="noreferrer" className="text-marca">ticket OXXO</a></span>}
                        {i.metodo_pago === "transferencia" && (
                          <span className="block text-suave">
                            Transferencia{i.estado_pago === "Pendiente" && i.apartado_hasta ? (i.apartado_hasta > ahoraIso ? ` · apartado hasta ${fecha(i.apartado_hasta)}` : " · apartado vencido") : ""}
                            {urlsComprobante.get(i.id) && <> · <a href={urlsComprobante.get(i.id)} target="_blank" rel="noreferrer" className="text-marca">comprobante</a></>}
                          </span>
                        )}
                      </td>
                      <td>
                        <form action={cambiarPago} className="flex gap-1">
                          <input type="hidden" name="inscripcion_id" value={i.id} />
                          <select key={i.estado_pago} name="pago" defaultValue={i.estado_pago} className="campo min-h-9 py-1 text-xs">{["Pendiente", "Por validar", "Pagado", "Reembolsado", "Perdido"].map((p) => <option key={p}>{p}</option>)}</select>
                          <button className="text-xs text-marca">Guardar</button>
                        </form>
                      </td>
                      <td><CeldaPlayera i={insPlayera.find((p) => p.id === i.id)!} /></td>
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

      <SeccionPlayeras combineId={id} objetivo={c.cupo || 100} ins={insPlayera} compradas={(c.playeras_compradas ?? {}) as Partial<Record<Talla, number>>}
        stockAnterior={stockAnterior} guia={guia} esGeneral={esGeneral} />

      <section className="tarjeta mb-6 p-5" style={{ borderTop: "3px solid var(--color-marca)" }}>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h2 className="titulo text-sm">Field Record · captura en sitio</h2>
          {c.field_record && <span className="chip">Activo · resultados en vivo</span>}
        </div>
        <p className="mb-3 text-xs text-suave">Tú entras con <b>Abrir Field Record</b>. El staff entra en las tabletas o en su celular con el <b>QR del staff</b>, o en <b>40yrd.mx/field</b> con la clave del día, sin usuario. Cada captura se ve al momento en el perfil del atleta; al Publicar se cierra. Cambiar la clave desconecta las tabletas.</p>
        <FormFieldRecord combineId={id} activo={!!c.field_record && !!c.field_codigo} clave={c.field_codigo && !claveDebil(c.field_codigo) ? c.field_codigo : null} sugerida={sugerirClave()}
          enlaceStaff={c.field_record && c.field_codigo ? rutaEnlaceStaff(id, c.field_codigo) : null}
          claveDeHoy={[c.field_codigo_fecha, c.fecha].includes(hoyMx())} />
        <h3 className="titulo mb-1 mt-6 text-sm">Grupos de rotación · pruebas físicas</h3>
        <p className="mb-3 text-xs text-suave">Los grupos se arman con la regla de quién va con quién; puedes ajustarlos. Cada estación verá estos grupos arriba de su lista.</p>
        <EditorGrupos combineId={id} ordenPos={(pos ?? []).map((p) => p.codigo)} guardada={c.field_grupos ?? null}
          atletas={(ins ?? []).filter((i) => i.estado_pago === "Pagado").map((i) => {
            const a = i.atletas as unknown as At;
            return { inscripcionId: i.id, folio: i.folio_atleta, nombre: a.nombre_completo, posicion: a.posicion_principal ?? "", grupo: i.grupo ?? null };
          })} />
      </section>

      {esGeneral && (
        <section className="tarjeta mb-6 p-5" style={{ borderTop: "3px solid var(--color-oro)" }}>
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h2 className="titulo text-sm">Pago en línea · Mercado Pago</h2>
            <span className={`chip ${c.inscripciones_abiertas ? "" : "opacity-60"}`}>{c.inscripciones_abiertas ? "Inscripciones abiertas" : "Inscripciones cerradas"}</span>
          </div>
          {!mpConfigurado() && <div className="my-2"><Aviso>Falta conectar la cuenta de Mercado Pago (llaves en Vercel). Mientras tanto el botón Pagar no aparece a los atletas.</Aviso></div>}
          {!c.publicado && <p className="mb-2 text-xs text-normal">Este Combine no está publicado en el calendario: los atletas no lo verán aunque abras inscripciones.</p>}
          <p className="mb-4 text-xs text-suave">Los atletas pagan desde el final del Pre-registro o desde Mi perfil con tarjeta, transferencia SPEI o efectivo en OXXO y tiendas. Al acreditarse, la inscripción pasa sola a Pagado y sale el correo de confirmación. Nunca se aceptan inscripciones el mismo día del evento.</p>
          <FormPagoEnLinea
            combineId={id}
            c={c}
            cierraPorOmision={fecha(fechaCierre({ fecha: c.fecha, inscripcion_cierra: null }))}
            equipos={(equipos ?? []).map((e) => ({ id: e.id, nombre: e.nombre, liga: (e.ligas as unknown as { nombre: string } | null)?.nombre ?? "" }))}
            lista={(listaSede ?? []).map((l) => (l.nombre ? `${l.numero_documento}, ${l.nombre}` : l.numero_documento)).join("\n")}
          />
          <div className="mt-5 border-t border-borde pt-4">
            <h3 className="titulo mb-2 text-xs">Cierre de cuentas</h3>
            <p className="num text-sm">Pagados: <b>{pagadas.length}</b>{c.cupo ? ` de ${c.cupo} lugares` : ""} · Cobrado: <b>{dinero(cobrado)}</b> · Con precio de equipo sede: <b>{conDescuento.length}</b></p>
            {conDescuento.length > 0 && (
              <table className="mt-2 w-full text-xs">
                <thead className="text-left text-suave"><tr><th className="py-1">Folio</th><th>Atleta</th><th>Precio</th><th>Validación contra la lista</th></tr></thead>
                <tbody>{conDescuento.map((i) => { const a = i.atletas as unknown as At; const ok = enLista.has(a.numero_documento ?? "") && a.equipo_id === c.equipo_sede_id; return (
                  <tr key={i.id} className="border-t border-borde"><td className="num py-1">{i.folio_atleta}</td><td>{a.nombre_completo}</td><td className="num">{dinero(i.precio_aplicado)}</td><td className={ok ? "text-excelente" : "text-bajo"}>{ok ? "✓ En la lista del equipo sede" : "⚠ Ya no está en la lista o cambió de equipo: revisar"}</td></tr>
                ); })}</tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {esGeneral && (
        <section className="tarjeta mb-6 p-5" style={{ borderTop: "3px solid var(--color-marca)" }}>
          <h2 className="titulo mb-1 text-sm">Aviso de nuevo Combine · correo a todos los registrados</h2>
          <p className="mb-4 text-xs text-suave">Sale una sola vez por Combine a los atletas que aceptaron avisos en su Pre-registro (y a su tutor si es menor). Quien ya está inscrito en este Combine no lo recibe.</p>
          <FormAvisoCombine combineId={id} listo={!!(c.publicado && c.inscripciones_abiertas && c.precio)} enviadoEn={c.aviso_enviado_en ?? null}
            repite={avisoLista.filter((d) => d.datos.tipo === "repite").length} primero={avisoLista.filter((d) => d.datos.tipo === "primero").length} />
        </section>
      )}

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
        <p className="mb-3 text-xs text-suave">Descarga el formato con los inscritos (cada uno sale en la hoja de su posición), entrégalo a los coaches de posición y cárgalo lleno. Si hay errores no se guarda nada y se indica la hoja y el renglón. Al publicarse suman el 10 % de la puntuación del Combine (las pruebas físicas, el 90 %) y se recalculan estrellas y rankings.</p>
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
