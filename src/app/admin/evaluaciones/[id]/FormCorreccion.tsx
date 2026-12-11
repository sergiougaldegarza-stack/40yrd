"use client";
import { startTransition, useActionState } from "react";
import { corregirEvaluacion } from "../../acciones";
import { Aviso } from "@/components/ui";
import { MOTIVOS_SD, type FilaCaptura } from "@/lib/captura";

const PR = [["10Y_SPLIT", "10-Yard Split (s)"], ["40Y_DASH", "40-Yard Dash (s)"], ["20Y_SHUTTLE", "20-Yard Shuttle (s)"], ["3CONE_DRILL", "3-Cone Drill (s)"], ["VERTICAL_JUMP", "Vertical Jump (pulgadas)"], ["BROAD_JUMP", "Broad Jump (pulgadas)"]] as const;
const CLAVE_CONF: Record<string, string> = { "Confirmar 10Y": "10Y_SPLIT", "Confirmar 40Y": "40Y_DASH", "Confirmar Shuttle": "20Y_SHUTTLE", "Confirmar 3-Cone": "3CONE_DRILL", "Confirmar Vertical": "VERTICAL_JUMP", "Confirmar Broad": "BROAD_JUMP" };
const s = (v: unknown) => (v == null ? "" : String(v));

export function FormCorreccion({ id, fila: f, confirmados, evaluador, posiciones, alertasConfirmar }: { id: string; fila: FilaCaptura; confirmados: string[]; evaluador: string; posiciones: string[]; alertasConfirmar: string[] }) {
  const [estado, accion, pendiente] = useActionState(corregirEvaluacion, undefined);
  const inp = (n: string, v: unknown, t = "") => (<div><label className="etq" htmlFor={n}>{t}</label><input id={n} name={n} defaultValue={s(v)} className="campo num" inputMode="decimal" /></div>);
  return (
    <form className="tarjeta flex flex-col gap-5 p-5" onSubmit={(ev) => { ev.preventDefault(); const datos = new FormData(ev.currentTarget); startTransition(() => accion(datos)); }}>
      <input type="hidden" name="evaluacion_id" value={id} />
      <h2 className="titulo text-sm">Corregir en sitio (solo el día del Combine)</h2>
      <p className="text-xs text-suave">Escribe números, F para intento inválido o NR si el atleta no presentó la prueba.</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div><label className="etq" htmlFor="posicion">Posición</label><select id="posicion" name="posicion" defaultValue={f.posicion ?? ""} className="campo">{posiciones.map((p) => <option key={p}>{p}</option>)}</select></div>
        {inp("estatura_pies", f.estatura_pies, "Estatura: pies")}{inp("estatura_pulg", f.estatura_pulg, "pulgadas")}
        <div><label className="etq" htmlFor="estatura_fracc">fracción</label><select id="estatura_fracc" name="estatura_fracc" defaultValue={s(f.estatura_fracc ?? 0)} className="campo">{[["0", "—"], ["0.125", "1/8"], ["0.25", "1/4"], ["0.375", "3/8"], ["0.5", "1/2"], ["0.625", "5/8"], ["0.75", "3/4"], ["0.875", "7/8"]].map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
        {inp("peso", f.peso, "Peso (lb)")}{inp("brazo", f.brazo, "Largo de brazo (pulg)")}{inp("mano", f.mano, "Tamaño de mano (pulg)")}{inp("wingspan", f.wingspan, "Wingspan (pulg)")}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {PR.map(([c, t]) => (
          <div key={c} className="grid grid-cols-2 gap-2">
            {inp(`${c}_1`, f.intentos[c][0], `${t} · intento 1`)}{inp(`${c}_2`, f.intentos[c][1], "intento 2")}
          </div>
        ))}
        <div className="grid grid-cols-2 gap-2 md:col-span-2 md:grid-cols-4">
          {inp("bench_carga_1", f.bench[0].carga, "Bench carga 1 (lb)")}{inp("bench_reps_1", f.bench[0].reps, "repeticiones 1")}
          {inp("bench_carga_2", f.bench[1].carga, "Bench carga 2 (lb)")}{inp("bench_reps_2", f.bench[1].reps, "repeticiones 2")}
        </div>
      </div>
      {alertasConfirmar.length > 0 && (
        <div className="flex flex-col gap-2 rounded-lg border border-normal p-3 text-sm">
          <p className="text-normal">Estos valores son mejores que el récord NFL. Confirma con el evaluador o repite el intento:</p>
          {alertasConfirmar.map((a) => <label key={a} className="flex items-center gap-2"><input type="checkbox" name="confirmar" value={CLAVE_CONF[a]} defaultChecked={confirmados.includes(CLAVE_CONF[a])} className="h-5 w-5" /> {a.replace("Confirmar", "Confirmo")} con el evaluador</label>)}
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <div><label className="etq" htmlFor="evaluador">Evaluador (uso interno)</label><input id="evaluador" name="evaluador" defaultValue={evaluador} className="campo" /></div>
        <div><label className="etq" htmlFor="observaciones">Observaciones (uso interno)</label><input id="observaciones" name="observaciones" defaultValue={s(f.observaciones)} className="campo" /></div>
        <div className="md:col-span-2"><label className="etq" htmlFor="motivo_sd">Motivo de pruebas sin dato (obligatorio si alguna queda vacía o NR; en público solo se ve &quot;SD&quot;)</label>
          <select id="motivo_sd" name="motivo_sd" defaultValue={f.motivo_sd ?? ""} className="campo">
            <option value="">— Sin pruebas sin dato —</option>
            {MOTIVOS_SD.map((m) => <option key={m} value={m}>{m}</option>)}
            {f.motivo_sd && !(MOTIVOS_SD as readonly string[]).includes(f.motivo_sd) && <option value={f.motivo_sd}>{f.motivo_sd}</option>}
          </select></div>
      </div>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.ok && <Aviso tipo="ok">{estado.ok}{estado.filas?.[0]?.alertas.length ? ` · ${estado.filas[0].alertas.join("; ")}` : ""}</Aviso>}
      <button className="btn btn-marca" disabled={pendiente}>{pendiente ? "Guardando…" : "Guardar y recalcular"}</button>
    </form>
  );
}
