"use client";
import { useActionState } from "react";
import { CreditCard, Landmark, Store } from "lucide-react";
import { pagarInscripcion } from "@/app/pago/acciones";
import type { OpcionCombine } from "@/lib/inscripcionEnLinea";

const dinero = (n: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
const dia = (f: string) => new Intl.DateTimeFormat("es-MX", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${f}T12:00:00Z`));

/** Formas de pago que acepta Mercado Pago Checkout Pro en México. */
export function FormasDePago() {
  const f = [
    { i: CreditCard, t: "Tarjeta de crédito o débito" },
    { i: Landmark, t: "Transferencia (SPEI)" },
    { i: Store, t: "Efectivo en OXXO y tiendas" },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {f.map(({ i: I, t }) => (
        <span key={t} className="inline-flex items-center gap-1.5 rounded-full border border-borde px-3 py-1 text-xs text-suave"><I size={14} className="text-marca" />{t}</span>
      ))}
    </div>
  );
}

function BotonPagar({ c, pase }: { c: OpcionCombine; pase?: string }) {
  const [estado, accion, pendiente] = useActionState(pagarInscripcion, undefined);
  if (c.estado === "pagado") return <span className="chip">✓ Inscrito y pagado</span>;
  if (c.lleno && c.estado === "sin_inscripcion") return <span className="text-sm text-normal">Cupo lleno</span>;
  return (
    <form action={accion} className="flex flex-col items-end gap-1">
      <input type="hidden" name="combine_id" value={c.id} />
      {pase && <input type="hidden" name="pase" value={pase} />}
      <button className="btn btn-marca min-w-40" disabled={pendiente}>{pendiente ? "Abriendo Mercado Pago…" : `Pagar ${dinero(c.monto)}`}</button>
      {c.estado === "pendiente" && !estado?.error && <span className="text-xs text-normal">Pago pendiente. Si ya pagaste en OXXO o por transferencia, se confirma solo al acreditarse.</span>}
      {estado?.error && <span className="max-w-xs text-right text-xs text-bajo">{estado.error}</span>}
    </form>
  );
}

/** Lista de Combines con inscripción abierta y su botón Pagar (Pre-registro y Mi perfil). */
export function InscribirCombine({ combines, pase, titulo = "Inscríbete a un Combine" }: { combines: OpcionCombine[]; pase?: string; titulo?: string }) {
  return (
    <section className="tarjeta p-5">
      <h2 className="titulo mb-1 text-sm">{titulo}</h2>
      {combines.length === 0 ? (
        <p className="text-sm text-suave">Por ahora no hay Combines con inscripción abierta. Te avisaremos por correo cuando abra el siguiente.</p>
      ) : (
        <>
          <p className="mb-3 text-xs text-suave">El pago se hace en la página segura de Mercado Pago; 40 YRD no ve ni guarda los datos de tu tarjeta. Al acreditarse te llega el correo de confirmación.</p>
          <FormasDePago />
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
                <BotonPagar c={c} pase={pase} />
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
