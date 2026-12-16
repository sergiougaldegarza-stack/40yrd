"use client";
import { useActionState, useState } from "react";
import { Copy, CreditCard, Landmark, Store, Upload } from "lucide-react";
import { elegirTransferencia, pagarInscripcion, subirComprobante } from "@/app/pago/acciones";
import type { OpcionCombine } from "@/lib/inscripcionEnLinea";

const dinero = (n: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
const dia = (f: string) => new Intl.DateTimeFormat("es-MX", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${f}T12:00:00Z`));

/** Formas de pago disponibles: Mercado Pago (tarjeta, SPEI, OXXO) y transferencia directa sin comisión. */
export function FormasDePago({ mp = true, transf = false }: { mp?: boolean; transf?: boolean }) {
  const f = [
    ...(mp ? [{ i: CreditCard, t: "Tarjeta de crédito o débito" }, { i: Store, t: "Efectivo en OXXO y tiendas" }] : []),
    ...(transf ? [{ i: Landmark, t: "Transferencia directa (sin comisión)" }] : mp ? [{ i: Landmark, t: "Transferencia (SPEI)" }] : []),
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {f.map(({ i: I, t }) => (
        <span key={t} className="inline-flex items-center gap-1.5 rounded-full border border-borde px-3 py-1 text-xs text-suave"><I size={14} className="text-marca" />{t}</span>
      ))}
    </div>
  );
}

const hora = (iso: string) => new Intl.DateTimeFormat("es-MX", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Mexico_City" }).format(new Date(iso));

function Dato({ k, v, copiar }: { k: string; v: string; copiar?: boolean }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 border-t border-borde py-1.5 first:border-0">
      <span className="text-xs text-suave">{k}</span>
      <span className="flex items-center gap-2 text-right font-semibold">
        <span className={copiar ? "num" : ""}>{v}</span>
        {copiar && <button type="button" onClick={() => { navigator.clipboard?.writeText(v); setOk(true); }} className="text-marca" title="Copiar">{ok ? <span className="text-xs">✓</span> : <Copy size={14} />}</button>}
      </span>
    </div>
  );
}

/** Panel de transferencia: datos de la cuenta, monto, concepto y subir comprobante. */
function PanelTransferencia({ c, pase }: { c: OpcionCombine; pase?: string }) {
  const [datos, pedir, pidiendo] = useActionState(elegirTransferencia, undefined);
  const [subida, subir, subiendo] = useActionState(subirComprobante, undefined);
  if (subida?.subido) return <p className="tarjeta mt-2 p-3 text-sm text-excelente">✓ Recibimos tu comprobante. Lo validamos y te llega el correo de confirmación.</p>;
  if (!datos?.datos) return (
    <form action={pedir} className="flex flex-col items-end gap-1">
      <input type="hidden" name="combine_id" value={c.id} />
      {pase && <input type="hidden" name="pase" value={pase} />}
      <button className="btn min-w-40 border border-marca text-marca" disabled={pidiendo}>{pidiendo ? "Apartando…" : c.transferencia ? "Ver datos para transferir" : "Pagar por transferencia"}</button>
      {datos?.error && <span className="max-w-xs text-right text-xs text-bajo">{datos.error}</span>}
    </form>
  );
  const d = datos.datos;
  return (
    <div className="mt-2 w-full rounded-xl border border-marca/40 bg-marca/5 p-4">
      <p className="mb-2 text-sm"><b>Transferencia directa, sin comisión.</b> <span className="text-suave">Tu lugar está apartado hasta el <b className="text-texto">{hora(d.apartado_hasta)}</b>. Sube tu comprobante antes de esa hora.</span></p>
      <Dato k="Banco" v={d.banco} />
      <Dato k="Titular" v={d.titular} />
      <Dato k="CLABE" v={d.clabe} copiar />
      <Dato k="Monto exacto" v={dinero(d.monto)} />
      <Dato k="Concepto (tu folio)" v={d.concepto} copiar />
      <p className="mt-2 rounded-lg border-2 border-oro bg-oro/10 p-2 text-sm">
        <b>Importante:</b> escribe tu folio <b className="num">{d.concepto}</b> en el <b>concepto o referencia</b> de tu transferencia. Así sabemos que el pago es tuyo y lo confirmamos más rápido.
      </p>
      <form action={subir} className="mt-3 flex flex-wrap items-center gap-2">
        <input type="hidden" name="combine_id" value={c.id} />
        {pase && <input type="hidden" name="pase" value={pase} />}
        <input type="file" name="comprobante" accept="image/*,application/pdf" required className="text-xs" />
        <button className="btn btn-marca" disabled={subiendo}><Upload size={14} className="mr-1 inline" />{subiendo ? "Subiendo…" : "Subir comprobante"}</button>
        {subida?.error && <span className="w-full text-xs text-bajo">{subida.error}</span>}
      </form>
      <p className="mt-2 text-xs text-suave">Foto o PDF, máximo 5 MB. Validamos tu pago en la plataforma y te llega el correo de confirmación.</p>
    </div>
  );
}

function BotonPagar({ c, pase, transf }: { c: OpcionCombine; pase?: string; transf: boolean }) {
  const [estado, accion, pendiente] = useActionState(pagarInscripcion, undefined);
  return (
    <form action={accion} className="flex flex-col items-end gap-1">
      <input type="hidden" name="combine_id" value={c.id} />
      {pase && <input type="hidden" name="pase" value={pase} />}
      <button className="btn btn-marca min-w-40" disabled={pendiente}>{pendiente ? "Abriendo Mercado Pago…" : `Pagar ${dinero(c.monto)}${transf ? " con Mercado Pago" : ""}`}</button>
      {c.estado === "pendiente" && !c.transferencia && !estado?.error && <span className="text-xs text-normal">Pago pendiente. Si ya pagaste en OXXO o por SPEI, se confirma solo al acreditarse.{c.apartado_hasta && new Date(c.apartado_hasta) > new Date() ? <> Tu lugar está apartado hasta el <b>{hora(c.apartado_hasta)}</b>.</> : null}</span>}
      {estado?.error && <span className="max-w-xs text-right text-xs text-bajo">{estado.error}</span>}
    </form>
  );
}

function Pago({ c, pase, mp, transf }: { c: OpcionCombine; pase?: string; mp: boolean; transf: boolean }) {
  if (c.estado === "pagado") return <span className="chip">✓ Inscrito y pagado</span>;
  if (c.estado === "por_validar") return <span className="text-sm text-normal">Comprobante recibido · validando tu pago</span>;
  if (c.lleno && c.estado === "sin_inscripcion") return <span className="text-sm text-normal">Cupo lleno</span>;
  return (
    <div className="flex flex-col items-end gap-2">
      {mp && <BotonPagar c={c} pase={pase} transf={transf} />}
      {transf && <PanelTransferencia c={c} pase={pase} />}
    </div>
  );
}

/** Lista de Combines con inscripción abierta y su botón Pagar (Pre-registro y Mi perfil). */
export function InscribirCombine({ combines, pase, titulo = "Inscríbete a un Combine", mp = true, transf = false }: { combines: OpcionCombine[]; pase?: string; titulo?: string; mp?: boolean; transf?: boolean }) {
  return (
    <section className="tarjeta p-5">
      <h2 className="titulo mb-1 text-sm">{titulo}</h2>
      {combines.length === 0 ? (
        <p className="text-sm text-suave">Por ahora no hay Combines con inscripción abierta. Te avisaremos por correo cuando abra el siguiente.</p>
      ) : (
        <>
          <p className="mb-3 text-xs text-suave">{mp ? "Con Mercado Pago pagas en su página segura; 40 YRD no ve ni guarda los datos de tu tarjeta. " : ""}{transf ? "Por transferencia directa no hay comisión: subes tu comprobante y lo validamos. " : ""}Al confirmarse tu pago te llega el correo de confirmación.</p>
          <FormasDePago mp={mp} transf={transf} />
          <div className="mt-3">
            {combines.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-borde py-3 first:border-0">
                <div className="min-w-0">
                  <p className="font-semibold">{c.nombre}</p>
                  <p className="text-sm text-suave">{dia(c.fecha)}{c.hora_inicio ? ` · ${c.hora_inicio.slice(0, 5)} h` : ""} · {c.sede}, {c.ciudad}</p>
                  <p className="text-xs text-suave">
                    {c.descuento ? <><s>{dinero(c.precio_lista)}</s> <span className="text-marca">Precio equipo sede</span> · </> : null}
                    Inscripciones hasta el {dia(c.cierra)}
                  </p>
                </div>
                <Pago c={c} pase={pase} mp={mp} transf={transf} />
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
