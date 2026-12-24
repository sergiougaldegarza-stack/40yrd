"use client";
import { useActionState, useState } from "react";
import { ChevronDown, Copy, CreditCard, Landmark, Store, Upload } from "lucide-react";
import { elegirTransferencia, pagarInscripcion, subirComprobante } from "@/app/pago/acciones";
import type { OpcionCombine } from "@/lib/inscripcionEnLinea";
import type { DatosParaTransferir } from "@/app/pago/acciones";
import { TALLAS, guiaLlena, type GuiaPlayeras } from "@/lib/playeras";

/** Talla de playera, obligatoria antes de pagar (Checo 2026-12-24). */
function EscogerTalla({ talla, setTalla, guia }: { talla: string; setTalla: (t: string) => void; guia: GuiaPlayeras | null }) {
  const [verGuia, setVerGuia] = useState(false);
  return (
    <div className="mb-1">
      <p className="mb-2 text-base font-bold">1 · Escoge la talla de tu playera</p>
      <div className="flex flex-wrap items-center gap-2">
        {TALLAS.map((t) => (
          <button key={t} type="button" onClick={() => setTalla(t)} aria-pressed={talla === t}
            className={`num min-w-12 rounded-lg border-2 px-3 py-1.5 text-base font-black ${talla === t ? "border-marca bg-marca text-fondo" : "border-borde hover:border-marca"}`}>{t}</button>
        ))}
        {guiaLlena(guia) && <button type="button" onClick={() => setVerGuia((v) => !v)} className="text-xs text-marca underline">Guía de medidas</button>}
      </div>
      {verGuia && guia && (
        <table className="mt-2 text-xs">
          <thead className="text-suave"><tr><th className="pr-4 text-left">Talla</th><th className="pr-4 text-left">Pecho</th><th className="text-left">Largo</th></tr></thead>
          <tbody>{TALLAS.map((t) => <tr key={t}><td className="num pr-4 font-bold">{t}</td><td className="pr-4">{guia.medidas[t]?.pecho || "—"}</td><td>{guia.medidas[t]?.largo || "—"}</td></tr>)}</tbody>
        </table>
      )}
      <p className="mb-1 mt-3 text-base font-bold">2 · Escoge cómo pagar</p>
    </div>
  );
}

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

/** Un paso numerado de la transferencia. */
function Paso({ n, titulo, children }: { n: number; titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-marca text-lg font-black text-fondo">{n}</span>
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-base font-bold">{titulo}</p>
        {children}
      </div>
    </div>
  );
}

function Copiar({ v, grande }: { v: string; grande?: boolean }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" onClick={() => { navigator.clipboard?.writeText(v); setOk(true); }}
      className={`num inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-black ${grande ? "border-oro bg-oro/15 text-2xl text-oro" : "border-borde text-lg"}`}>
      {v} {ok ? <span className="text-xs text-excelente">✓ copiado</span> : <Copy size={16} className="text-marca" />}
    </button>
  );
}

/** Subir comprobante (transferencia) o foto del ticket (OXXO); la inscripción pasa a "Por validar". */
function SubirComprobante({ c, pase, boton = "Subir" }: { c: OpcionCombine; pase?: string; boton?: string }) {
  const [subida, subir, subiendo] = useActionState(subirComprobante, undefined);
  if (subida?.subido) return <p className="text-base font-semibold text-excelente">✓ Recibido. Lo validamos y te avisamos por correo.</p>;
  return (
    <form action={subir} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="combine_id" value={c.id} />
      {pase && <input type="hidden" name="pase" value={pase} />}
      <input type="file" name="comprobante" accept="image/*,application/pdf" required className="max-w-full text-xs" />
      <button className="btn btn-marca" disabled={subiendo}><Upload size={14} className="mr-1 inline" />{subiendo ? "Subiendo…" : boton}</button>
      {subida?.error && <p className="w-full text-xs text-bajo">{subida.error}</p>}
    </form>
  );
}

/** Transferencia en 3 pasos (Checo 2026-12-16: "la gente no lee", pantalla simple). */
function PanelTransferencia({ c, pase, d }: { c: OpcionCombine; pase?: string; d: DatosParaTransferir }) {
  return (
    <div className="flex w-full flex-col gap-5 rounded-xl border border-marca/40 bg-marca/5 p-4">
      <Paso n={1} titulo={`Transfiere ${dinero(d.monto)}`}>
        <div className="flex flex-col items-start gap-1 text-sm">
          <span className="text-suave">CLABE</span>
          <Copiar v={d.clabe} />
          <span className="mt-1 text-suave">{d.banco} · {d.titular}</span>
        </div>
      </Paso>
      <Paso n={2} titulo="En concepto escribe tu folio">
        <Copiar v={d.concepto} grande />
      </Paso>
      <Paso n={3} titulo="Sube tu comprobante">
        <SubirComprobante c={c} pase={pase} />
      </Paso>
      <p className="border-t border-borde pt-3 text-xs text-suave">Lugar apartado hasta el <b className="text-texto">{hora(d.apartado_hasta)}</b></p>
    </div>
  );
}

/** OXXO (Checo 2026-12-16): genera el código en Mercado Pago, paga en caja y sube la foto del ticket. */
function PanelOxxo({ c, pase, talla }: { c: OpcionCombine; pase?: string; talla: string }) {
  const [estado, pagar, abriendo] = useActionState(pagarInscripcion, undefined);
  return (
    <div className="flex w-full flex-col gap-5 rounded-xl border border-marca/40 bg-marca/5 p-4">
      <Paso n={1} titulo="Genera tu código de pago">
        <form action={pagar} className="flex flex-col items-start gap-1">
          <input type="hidden" name="combine_id" value={c.id} />
          {pase && <input type="hidden" name="pase" value={pase} />}
          <input type="hidden" name="talla" value={talla} />
          <button className="btn btn-marca px-5" disabled={abriendo}>{abriendo ? "Abriendo Mercado Pago…" : "Generar código (elige OXXO)"}</button>
          {estado?.error && <p className="text-xs text-bajo">{estado.error}</p>}
        </form>
      </Paso>
      <Paso n={2} titulo={`Paga ${dinero(c.monto)} en caja con ese código`}><span className="text-sm text-suave">En OXXO o la tienda que elijas.</span></Paso>
      <Paso n={3} titulo="Sube la foto de tu ticket">
        <SubirComprobante c={c} pase={pase} />
      </Paso>
    </div>
  );
}

/** Botón grande de forma de pago (se despliega su información abajo). */
function BotonForma({ icono: I, titulo, sub, abierto, pendiente, ...p }: { icono: typeof CreditCard; titulo: string; sub: string; abierto?: boolean; pendiente?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...p} disabled={pendiente || p.disabled} aria-expanded={abierto}
      className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left disabled:opacity-60 ${abierto ? "border-marca bg-marca/20" : "border-marca/60 bg-marca/5 hover:bg-marca/15"}`}>
      <I size={28} className="shrink-0 text-marca" />
      <span className="flex-1"><span className="block text-base font-black">{pendiente ? "Un momento…" : titulo}</span><span className="block text-xs text-suave">{sub}</span></span>
      <ChevronDown size={20} className={`shrink-0 text-marca transition-transform ${abierto ? "rotate-180" : ""}`} />
    </button>
  );
}

/** Información desplegada de Tarjeta u OXXO: pasos cortos y el botón que abre Mercado Pago. */
function PanelMercadoPago({ c, pase, talla, pasos, boton }: { c: OpcionCombine; pase?: string; talla: string; pasos: string[]; boton: string }) {
  const [estado, pagar, abriendo] = useActionState(pagarInscripcion, undefined);
  return (
    <form action={pagar} className="flex flex-col gap-3 rounded-xl border border-marca/40 bg-marca/5 p-4">
      <input type="hidden" name="combine_id" value={c.id} />
      {pase && <input type="hidden" name="pase" value={pase} />}
          <input type="hidden" name="talla" value={talla} />
      {pasos.map((t, k) => (
        <p key={t} className="flex items-center gap-3 text-base font-semibold">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-marca text-sm font-black text-fondo">{k + 1}</span>{t}
        </p>
      ))}
      <button className="btn btn-marca self-start px-6 text-base" disabled={abriendo}>{abriendo ? "Abriendo Mercado Pago…" : boton}</button>
      {estado?.error && <p className="text-xs text-bajo">{estado.error}</p>}
    </form>
  );
}

type Forma = "tarjeta" | "oxxo" | "transf";

/** 3 botones grandes desplegables (Checo 2026-12-16): Tarjeta, OXXO y Transferencia. OXXO y transferencia suben comprobante. */
function Pago({ c, pase, mp, transf, guia }: { c: OpcionCombine; pase?: string; mp: boolean; transf: boolean; guia: GuiaPlayeras | null }) {
  const [datos, pedir, pidiendo] = useActionState(elegirTransferencia, undefined);
  const [abierto, setAbierto] = useState<Forma | null>(null);
  const [talla, setTalla] = useState(c.talla ?? "");
  if (c.estado === "pagado") return <p className="chip mt-2">✓ Inscrito y pagado{c.talla ? ` · Playera ${c.talla}` : ""}</p>;
  if (c.estado === "por_validar") return <p className="mt-2 text-base font-semibold text-normal">⏳ Recibimos tu comprobante. Lo validamos y te avisamos por correo.</p>;
  if (c.lleno && c.estado === "sin_inscripcion") return <p className="mt-2 text-base font-semibold text-normal">Cupo lleno</p>;
  const alternar = (f: Forma) => setAbierto((a) => (a === f ? null : f));
  const sinTalla = !talla;
  const enProceso = c.estado === "pendiente" && !c.transferencia;
  return (
    <div className="mt-2 flex w-full flex-col gap-2">
      {enProceso && <p className="rounded-lg border border-normal/50 bg-normal/10 p-3 text-sm font-semibold text-normal">⏳ Tu pago está en proceso. Si ya pagaste en OXXO, abre &quot;Pagar en OXXO&quot; y sube la foto de tu ticket.</p>}
      <EscogerTalla talla={talla} setTalla={setTalla} guia={guia} />
      {sinTalla && <p className="text-xs text-suave">Primero escoge tu talla para activar las formas de pago.</p>}
      {mp && (
        <>
          <BotonForma type="button" icono={CreditCard} titulo="Pagar con tarjeta" sub="Crédito o débito · Mercado Pago" disabled={sinTalla} abierto={abierto === "tarjeta"} onClick={() => alternar("tarjeta")} />
          {abierto === "tarjeta" && <PanelMercadoPago c={c} pase={pase} talla={talla} boton={`Pagar ${dinero(c.monto)}`} pasos={["Pagas en la página segura de Mercado Pago", "Tu lugar queda confirmado al instante"]} />}
          <BotonForma type="button" icono={Store} titulo="Pagar en OXXO" sub="En efectivo · sube tu ticket" disabled={sinTalla} abierto={abierto === "oxxo"} onClick={() => alternar("oxxo")} />
          {abierto === "oxxo" && <PanelOxxo c={c} pase={pase} talla={talla} />}
        </>
      )}
      {transf && (
        <>
          <form action={pedir} onSubmit={() => setAbierto("transf")}>
            <input type="hidden" name="combine_id" value={c.id} />
            {pase && <input type="hidden" name="pase" value={pase} />}
          <input type="hidden" name="talla" value={talla} />
            {abierto === "transf"
              ? <BotonForma type="button" icono={Landmark} titulo="Pagar por transferencia" sub="Sin comisión · sube tu comprobante" abierto pendiente={pidiendo} onClick={() => setAbierto(null)} />
              : <BotonForma disabled={sinTalla} icono={Landmark} titulo="Pagar por transferencia" sub="Sin comisión · sube tu comprobante" pendiente={pidiendo} />}
          </form>
          {abierto === "transf" && datos?.datos && <PanelTransferencia c={c} pase={pase} d={datos.datos} />}
          {datos?.error && <p className="text-xs text-bajo">{datos.error}</p>}
        </>
      )}
    </div>
  );
}

/** Lista de Combines con inscripción abierta y cómo pagar (Pre-registro y Mi perfil). */
export function InscribirCombine({ combines, guia = null, pase, titulo = "Inscríbete a un Combine", mp = true, transf = false }: { combines: OpcionCombine[]; guia?: GuiaPlayeras | null; pase?: string; titulo?: string; mp?: boolean; transf?: boolean }) {
  return (
    <section className="tarjeta p-5">
      <h2 className="titulo mb-2 text-sm">{titulo}</h2>
      {combines.length === 0 ? (
        <p className="text-sm text-suave">Por ahora no hay Combines con inscripción abierta. Te avisaremos por correo cuando abra el siguiente.</p>
      ) : (
        combines.map((c) => (
          <div key={c.id} className="border-t border-borde py-4 first:border-0 first:pt-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="min-w-0">
                <p className="text-lg font-bold">{c.nombre}</p>
                <p className="text-sm text-suave">{dia(c.fecha)}{c.hora_inicio ? ` · ${c.hora_inicio.slice(0, 5)} h` : ""} · {c.ciudad}</p>
              </div>
              <p className="num text-2xl font-black">{c.descuento ? <s className="mr-2 text-sm text-suave">{dinero(c.precio_lista)}</s> : null}{dinero(c.monto)}</p>
            </div>
            <Pago c={c} pase={pase} mp={mp} transf={transf} guia={guia} />
          </div>
        ))
      )}
    </section>
  );
}
