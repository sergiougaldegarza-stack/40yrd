import { guardarGuiaPlayeras, guardarPlayera, guardarPlayerasCompradas } from "../../acciones";
import { GRUPOS, TALLAS, cuadroVacio, grupoPlayera, proyectar, type Cuadro, type GuiaPlayeras, type Talla } from "@/lib/playeras";

export type InsPlayera = { id: string; estado_pago: string; talla_playera: string | null; talla_entregada: string | null; posicion: string };

const totalFila = (c: Cuadro, g: (typeof GRUPOS)[number]) => TALLAS.reduce((s, t) => s + c[g][t], 0);
const totalCol = (c: Cuadro, t: Talla) => GRUPOS.reduce((s, g) => s + c[g][t], 0);

function contar(ins: InsPlayera[], campo: "talla_playera" | "talla_entregada") {
  const c = cuadroVacio();
  for (const i of ins) {
    const g = grupoPlayera(i.posicion), t = i[campo] as Talla | null;
    if (g && t && TALLAS.includes(t)) c[g][t]++;
  }
  return c;
}

/** Cuadro de tallas por posición, compras, entregas, stock y guía de medidas. */
export function SeccionPlayeras({ combineId, objetivo, ins, compradas, stockAnterior, guia, esGeneral }: {
  combineId: string; objetivo: number; ins: InsPlayera[]; compradas: Partial<Record<Talla, number>>;
  stockAnterior: Record<Talla, number>; guia: GuiaPlayeras | null; esGeneral: boolean;
}) {
  // Cuentan con su talla real los inscritos que ya pagaron o mandaron comprobante.
  const reales = ins.filter((i) => ["Pagado", "Por validar"].includes(i.estado_pago));
  const real = contar(reales, "talla_playera");
  const nReal = GRUPOS.reduce((s, g) => s + totalFila(real, g), 0);
  const { total, base } = proyectar(real, objetivo);
  const entregadas = contar(ins, "talla_entregada");
  const nEntregadas = GRUPOS.reduce((s, g) => s + totalFila(entregadas, g), 0);
  return (
    <section className="tarjeta mb-6 p-5">
      <h2 className="titulo mb-1 text-sm">👕 Playeras · tallas</h2>
      <p className="mb-3 text-xs text-suave">
        Proyección a <b>{objetivo}</b> atletas. <b>{nReal}</b> inscritos ya cuentan con su talla real (pagados o con comprobante); el resto se reparte
        {base === "real" ? " con la distribución real de los inscritos." : " con el estimado inicial por posición (cálculo, no datos reales) hasta tener 20 inscritos con talla."}
        {" "}En cada celda: total proyectado y, abajo, cuántos son reales.
      </p>
      <div className="overflow-x-auto">
        <table className="num w-full text-sm">
          <thead className="text-suave"><tr><th className="py-1 text-left">Posición</th>{TALLAS.map((t) => <th key={t}>{t}</th>)}<th>Total</th></tr></thead>
          <tbody>
            {GRUPOS.map((g) => (
              <tr key={g} className="border-t border-borde text-center">
                <td className="py-1 text-left font-bold">{g}</td>
                {TALLAS.map((t) => <td key={t}>{total[g][t] || "–"}{real[g][t] > 0 && <span className="block text-[10px] text-excelente">{real[g][t]} real{real[g][t] > 1 ? "es" : ""}</span>}</td>)}
                <td className="font-bold">{totalFila(total, g)}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-borde text-center font-black">
              <td className="py-1 text-left">Total</td>{TALLAS.map((t) => <td key={t}>{totalCol(total, t)}</td>)}<td>{objetivo}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3 className="titulo mb-2 mt-6 text-xs">Compra, entrega y stock</h3>
      <form action={guardarPlayerasCompradas}>
        <input type="hidden" name="combine_id" value={combineId} />
        <div className="overflow-x-auto">
          <table className="num w-full text-sm">
            <thead className="text-suave"><tr><th className="py-1 text-left"></th>{TALLAS.map((t) => <th key={t}>{t}</th>)}<th>Total</th></tr></thead>
            <tbody className="text-center">
              <tr className="border-t border-borde"><td className="py-1 text-left text-suave">Stock de Combines anteriores</td>{TALLAS.map((t) => <td key={t}>{stockAnterior[t]}</td>)}<td>{TALLAS.reduce((s, t) => s + stockAnterior[t], 0)}</td></tr>
              <tr className="border-t border-borde"><td className="py-1 text-left">Compradas para este Combine</td>
                {TALLAS.map((t) => <td key={t}>{esGeneral ? <input name={`compradas_${t}`} type="number" min={0} defaultValue={compradas[t] ?? 0} className="campo min-h-8 w-16 py-0 text-center" /> : (compradas[t] ?? 0)}</td>)}
                <td>{TALLAS.reduce((s, t) => s + (compradas[t] ?? 0), 0)}</td></tr>
              <tr className="border-t border-borde"><td className="py-1 text-left">Entregadas</td>{TALLAS.map((t) => <td key={t}>{totalCol(entregadas, t)}</td>)}<td>{nEntregadas}</td></tr>
              <tr className="border-t border-borde font-bold"><td className="py-1 text-left">Sobran (stock para el siguiente)</td>{TALLAS.map((t) => <td key={t}>{stockAnterior[t] + (compradas[t] ?? 0) - totalCol(entregadas, t)}</td>)}<td>{TALLAS.reduce((s, t) => s + stockAnterior[t] + (compradas[t] ?? 0) - totalCol(entregadas, t), 0)}</td></tr>
            </tbody>
          </table>
        </div>
        {esGeneral && <button className="btn btn-sec mt-2 text-xs">Guardar compradas</button>}
      </form>

      {nEntregadas > 0 && (
        <>
          <h3 className="titulo mb-2 mt-6 text-xs">Histórico · entregadas por posición</h3>
          <table className="num w-full text-sm">
            <thead className="text-suave"><tr><th className="py-1 text-left">Posición</th>{TALLAS.map((t) => <th key={t}>{t}</th>)}<th>Total</th></tr></thead>
            <tbody className="text-center">{GRUPOS.filter((g) => totalFila(entregadas, g) > 0).map((g) => (
              <tr key={g} className="border-t border-borde"><td className="py-1 text-left font-bold">{g}</td>{TALLAS.map((t) => <td key={t}>{entregadas[g][t] || "–"}</td>)}<td>{totalFila(entregadas, g)}</td></tr>
            ))}</tbody>
          </table>
        </>
      )}

      {esGeneral && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-bold">Guía de medidas{guia?.proveedor ? ` · ${guia.proveedor}` : " · por llenar"}</summary>
          <p className="my-2 text-xs text-suave">Aplica a todos los Combines. Llénala con las medidas del proveedor y cámbiala si cambias de proveedor. Mientras esté vacía, el atleta no ve el enlace «Guía de medidas».</p>
          <form action={guardarGuiaPlayeras} className="flex flex-col gap-2">
            <input type="hidden" name="combine_id" value={combineId} />
            <input name="proveedor" defaultValue={guia?.proveedor ?? ""} placeholder="Proveedor" className="campo max-w-xs" />
            <table className="text-sm">
              <thead className="text-suave"><tr><th className="text-left">Talla</th><th className="text-left">Pecho</th><th className="text-left">Largo</th></tr></thead>
              <tbody>{TALLAS.map((t) => (
                <tr key={t}><td className="num pr-3 font-bold">{t}</td>
                  <td className="pr-2"><input name={`pecho_${t}`} defaultValue={guia?.medidas[t]?.pecho ?? ""} placeholder="p. ej. 96–101 cm" className="campo min-h-8 w-36 py-0" /></td>
                  <td><input name={`largo_${t}`} defaultValue={guia?.medidas[t]?.largo ?? ""} placeholder="p. ej. 71 cm" className="campo min-h-8 w-36 py-0" /></td></tr>
              ))}</tbody>
            </table>
            <button className="btn btn-sec self-start text-xs">Guardar guía</button>
          </form>
        </details>
      )}
    </section>
  );
}

/** Celda de la lista de inscritos: talla que pidió y la que se llevó el día del Combine. */
export function CeldaPlayera({ i }: { i: InsPlayera }) {
  return (
    <form action={guardarPlayera} className="flex items-center gap-1 text-xs">
      <input type="hidden" name="inscripcion_id" value={i.id} />
      <select name="talla_playera" defaultValue={i.talla_playera ?? ""} title="Talla que pidió" className="campo min-h-8 py-0 text-xs">
        <option value="">Pidió…</option>{TALLAS.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
      <select name="talla_entregada" defaultValue={i.talla_entregada ?? ""} title="Talla que se llevó" className={`campo min-h-8 py-0 text-xs ${i.talla_entregada ? "text-excelente" : ""}`}>
        <option value="">Sin entregar</option>{TALLAS.map((t) => <option key={t} value={t}>✓ Se llevó {t}</option>)}
      </select>
      <button className="text-marca">Guardar</button>
    </form>
  );
}
