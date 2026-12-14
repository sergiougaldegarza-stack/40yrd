"use client";
import { useActionState, useMemo, useState, useTransition } from "react";
import { enviarGrupos, guardarGrupos, moverGrupo } from "../../acciones";
import { Aviso } from "@/components/ui";
import { bloquesConInscritos, ordenarGrupos, posCorta, sugerirGrupos, totalesPorGrupo, type ConfigGrupos } from "@/lib/fieldGrupos";

type Atleta = { inscripcionId: string; folio: number; nombre: string; posicion: string; grupo: string | null };

/** Grupos de rotación para las pruebas físicas: parejos en número, combinando posiciones libremente (Checo). */
export function EditorGrupos({ combineId, ordenPos, atletas, guardada }: { combineId: string; ordenPos: string[]; atletas: Atleta[]; guardada: ConfigGrupos | null }) {
  const conteos = useMemo(() => {
    const c: Record<string, number> = {};
    for (const a of atletas) c[a.posicion] = (c[a.posicion] ?? 0) + 1;
    return c;
  }, [atletas]);
  const posiciones = ordenPos.filter((p) => conteos[p]);
  const inicial = guardada?.grupos.length ? guardada.grupos : sugerirGrupos(conteos);
  const [n, setN] = useState(inicial.length);
  // posición → índice de grupo (o -1 sin grupo)
  const [asig, setAsig] = useState<Record<string, number>>(() => Object.fromEntries(posiciones.map((p) => [p, inicial.findIndex((g) => g.posiciones.includes(p))])));
  const [tope, setTope] = useState(guardada?.tope ? String(guardada.tope) : "");
  const [estado, accion, pendiente] = useActionState(guardarGrupos, undefined);
  const [moviendo, iniciar] = useTransition();
  const [envio, enviar, enviando] = useActionState(enviarGrupos, undefined);
  const [abierto, setAbierto] = useState<number | null>(null);

  const grupos = Array.from({ length: n }, (_, k) => ({ nombre: `G${k + 1}`, posiciones: posiciones.filter((p) => asig[p] === k) }));
  const totales = totalesPorGrupo(grupos, conteos);
  const sinGrupo = posiciones.filter((p) => !(asig[p] >= 0 && asig[p] < n));
  const sugerir = () => {
    const m = bloquesConInscritos(conteos);
    setN(m);
    const s = sugerirGrupos(conteos, m);
    setAsig(Object.fromEntries(posiciones.map((p) => [p, s.findIndex((g) => g.posiciones.includes(p))])));
  };
  const nombresGuardados = ordenarGrupos(atletas.map((a) => a.grupo).filter((g): g is string => !!g));

  if (!atletas.length) return <p className="text-xs text-suave">Aún no hay inscritos pagados para armar grupos.</p>;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <span className="etq">Número de grupos</span>
          <div className="flex items-center gap-1">
            <button type="button" className="btn btn-sec px-3" onClick={() => setN(Math.max(1, n - 1))}>−</button>
            <span className="num w-10 text-center text-xl font-black">{n}</span>
            <button type="button" className="btn btn-sec px-3" onClick={() => setN(Math.min(10, n + 1))}>+</button>
          </div>
        </div>
        <button type="button" className="btn btn-sec" onClick={sugerir}>↺ Aplicar regla de grupos</button>
        <span className="text-xs text-suave">{atletas.length} inscritos pagados · ≈ {Math.round(atletas.length / n)} por grupo</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {grupos.map((g, k) => (
          <button key={g.nombre} type="button" onClick={() => setAbierto(abierto === k ? null : k)} aria-expanded={abierto === k}
            className={`rounded-lg border px-3 py-2 text-left ${abierto === k ? "border-marca" : "border-borde"}`}>
            <div className="titulo text-sm">{g.nombre} · <span className="num">{totales[k]}</span> atletas {abierto === k ? "▴" : "▾"}</div>
            <div className="text-xs text-suave">{g.posiciones.map(posCorta).join(", ") || "sin posiciones"}</div>
          </button>
        ))}
        {sinGrupo.length > 0 && (
          <div className="rounded-lg border border-dashed border-borde px-3 py-2 text-xs text-bajo">
            Sin grupo: {sinGrupo.map((p) => `${posCorta(p)} (${conteos[p]})`).join(", ")}
          </div>
        )}
      </div>

      {abierto !== null && grupos[abierto] && (
        <div className="rounded-lg border border-marca p-3">
          <div className="mb-2 text-sm font-bold">{grupos[abierto].nombre} · {totales[abierto]} atletas</div>
          <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {atletas.filter((a) => grupos[abierto].posiciones.includes(a.posicion))
              .sort((x, y) => posiciones.indexOf(x.posicion) - posiciones.indexOf(y.posicion) || x.folio - y.folio)
              .map((a) => (
                <li key={a.inscripcionId} className="flex gap-2">
                  <span className="num w-8 text-suave">#{String(a.folio).padStart(2, "0")}</span>
                  <span className="flex-1 truncate">{a.nombre}</span>
                  <span className="text-xs font-bold text-suave">{posCorta(a.posicion)}</span>
                </li>
              ))}
          </ol>
          <p className="mt-2 text-xs text-suave">Según las posiciones marcadas. Los cambios a mano y las divisiones por máximo se ven en «Ajustar atleta por atleta» después de guardar.</p>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="text-sm">
          <thead className="text-left text-suave"><tr><th className="py-1 pr-4">Posición</th><th className="pr-4">Inscritos</th><th>Grupo</th></tr></thead>
          <tbody>
            {posiciones.map((p) => (
              <tr key={p} className="border-t border-borde">
                <td className="py-1.5 pr-4 font-bold">{posCorta(p)}</td>
                <td className="num pr-4">{conteos[p]}</td>
                <td className="flex gap-1 py-1.5">
                  {grupos.map((g, k) => (
                    <button key={g.nombre} type="button" onClick={() => setAsig({ ...asig, [p]: k })}
                      className={`rounded-md px-2.5 py-1 text-xs font-bold ${asig[p] === k ? "bg-marca text-fondo" : "border border-borde text-suave"}`}>{g.nombre}</button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form action={accion} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="combine_id" value={combineId} />
        <input type="hidden" name="config" value={JSON.stringify({ grupos, tope: tope ? Number(tope) : null })} />
        <div>
          <label className="etq" htmlFor="tope">Máximo por grupo (opcional)</label>
          <input id="tope" type="number" min={1} value={tope} onChange={(e) => setTope(e.target.value)} className="campo num w-28" placeholder="—" />
        </div>
        <button className="btn btn-marca" disabled={pendiente || sinGrupo.length > 0}>{guardada ? "Guardar y reasignar" : "Guardar grupos"}</button>
        {sinGrupo.length > 0 && <span className="text-xs text-bajo">Asigna todas las posiciones a un grupo.</span>}
        {nombresGuardados.length > 0 && <a href={`/admin/combines/${combineId}/hojas`} target="_blank" className="btn btn-sec">🖨 Hojas de respaldo por grupo</a>}
        {nombresGuardados.length > 0 && <a href={`/admin/combines/${combineId}/lista-grupos`} target="_blank" className="btn btn-sec">📋 Lista de grupos para inscritos</a>}
      </form>
      <p className="text-xs text-suave">Regla: linieros (OT, OG, C, DT, DE) juntos · WR con CB, S y DB · QB con RB · LB con TE. Puedes mover cualquier posición con un clic. Si un grupo pasa del máximo se parte en partes parejas (G1a, G1b…). Guardar reasigna a todos y borra los ajustes a mano. Position Drills sigue siendo por posición.</p>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}

      {nombresGuardados.length > 0 && (
        <div className="rounded-lg border border-borde p-3">
          <div className="mb-1 text-sm font-bold">📧 Enviar lista de grupos a los inscritos (1–2 días antes)</div>
          <p className="mb-2 text-xs text-suave">Cada inscrito pagado (y su tutor) recibe la lista con folio, nombre completo y grupo, con su grupo resaltado.
            {guardada?.enviado_en ? ` Última vez: ${new Date(guardada.enviado_en).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" })} a ${guardada.enviados ?? 0} inscritos.` : " Aún no se ha enviado."}</p>
          <form action={enviar} className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => { if (!confirm(`¿Enviar la lista de grupos por correo a ${atletas.length} inscritos?`)) e.preventDefault(); }}>
            <input type="hidden" name="combine_id" value={combineId} />
            <a href={`/admin/combines/${combineId}/correo-grupos`} target="_blank" className="btn btn-sec">👁 Ver correo</a>
            <button className="btn btn-marca" disabled={enviando}>{enviando ? "Enviando…" : guardada?.enviado_en ? "Reenviar lista" : "Enviar lista por correo"}</button>
          </form>
          {envio?.error && <div className="mt-2"><Aviso tipo="error">{envio.error}</Aviso></div>}
          {envio?.ok && <div className="mt-2"><Aviso tipo="ok">{envio.ok}</Aviso></div>}
        </div>
      )}

      {nombresGuardados.length > 0 && (
        <details className="rounded-lg border border-borde p-3">
          <summary className="cursor-pointer text-sm font-bold">Ajustar atleta por atleta</summary>
          <table className="mt-2 w-full text-sm">
            <tbody>
              {atletas.map((a) => (
                <tr key={a.inscripcionId} className="border-t border-borde">
                  <td className="num py-1.5 pr-3">{a.folio}</td><td className="pr-3">{a.nombre}</td><td className="pr-3">{posCorta(a.posicion)}</td>
                  <td>
                    <select className="campo py-1" defaultValue={a.grupo ?? ""} disabled={moviendo}
                      onChange={(e) => { const g = e.target.value; iniciar(async () => { await moverGrupo(combineId, a.inscripcionId, g); }); }}>
                      <option value="">Sin grupo</option>
                      {nombresGuardados.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
}
