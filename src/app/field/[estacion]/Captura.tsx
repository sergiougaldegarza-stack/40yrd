"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ordenarGrupos, posCorta, SIN_GRUPO } from "@/lib/fieldGrupos";
import { estacion as buscar, revisarEnvio, type CodigoEstacion, type EnvioEstacion, type Valor } from "@/lib/fieldEstaciones";
import { MOTIVOS_SD } from "@/lib/captura";
import type { AtletaLista } from "@/lib/fieldRecord";
import { enviarEstacion } from "../acciones";

type Texto = Record<string, string>; // lo que se escribe en cada casilla ("" , número o "F")
interface Pendiente { atletaId: string; env: EnvioEstacion }

const aTexto = (env: EnvioEstacion | null, i: number): Texto =>
  Object.fromEntries(Object.entries(env?.capturas?.[i] ?? {}).map(([k, v]) => [k, v == null ? "" : String(v)]));
const sinAcentos = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const coincide = (a: AtletaLista, q: string) => {
  const t = sinAcentos(q.trim()).replace(/^#/, "");
  return sinAcentos(a.nombre).includes(t) || String(a.folio) === String(Number(t)) || String(a.folio).padStart(2, "0") === t;
};
const aValor = (s: string | undefined): Valor => {
  const t = (s ?? "").trim().toUpperCase().replace(",", ".");
  if (!t) return null;
  if (t === "F") return "F";
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

/** Captura de una estación: lista → Captura 1 → Captura 2 → Enviar. Si se cae la señal, guarda en la tableta y reintenta. */
export function Captura({ combineId, estacion, lista: inicial }: { combineId: string; estacion: CodigoEstacion; lista: AtletaLista[] }) {
  const e = buscar(estacion)!;
  const claveCola = `field-cola-${combineId}-${estacion}`;
  const [lista, setLista] = useState(inicial);
  const [sel, setSel] = useState(() => Math.max(0, inicial.findIndex((a) => !a.capturado)));
  const [caps, setCaps] = useState<Texto[]>(() => [aTexto(inicial[sel]?.ultimo ?? null, 0), aTexto(inicial[sel]?.ultimo ?? null, 1)]);
  const [error, setError] = useState<string | null>(null);
  const [cola, setCola] = useState<Pendiente[]>([]);
  const [enLinea, setEnLinea] = useState(true);
  const [sd, setSd] = useState(false);
  const [busca, setBusca] = useState("");
  // Grupos de rotación: Medidas ve a todos; las demás estaciones recuerdan el grupo elegido en la tableta.
  const grupos = ordenarGrupos(inicial.map((a) => a.grupo ?? SIN_GRUPO));
  const hayGrupos = grupos.some((g) => g !== SIN_GRUPO);
  const claveGrupo = `fr-grupo-${combineId}-${estacion}`;
  const [grupo, setGrupo] = useState("Todos");
  useEffect(() => {
    if (!hayGrupos || estacion === "medidas") return;
    const t = setTimeout(() => {
      const g = localStorage.getItem(claveGrupo);
      const elegido = g && grupos.includes(g) ? g : grupos[0];
      setGrupo(elegido);
      const i = inicial.findIndex((a) => (a.grupo ?? SIN_GRUPO) === elegido && !a.capturado);
      if (i >= 0) { setSel(i); setCaps([aTexto(inicial[i].ultimo, 0), aTexto(inicial[i].ultimo, 1)]); }
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const enGrupo = (a: AtletaLista) => grupo === "Todos" || (a.grupo ?? SIN_GRUPO) === grupo;
  const primerCampo = useRef<HTMLInputElement>(null);
  const actual = lista[sel];

  // Cola guardada en la tableta (envíos que no salieron por falta de señal)
  useEffect(() => {
    const t = setTimeout(() => { try { setCola(JSON.parse(localStorage.getItem(claveCola) ?? "[]")); } catch { /* vacía */ } }, 0);
    return () => clearTimeout(t);
  }, [claveCola]);
  const guardarCola = useCallback((c: Pendiente[]) => { setCola(c); localStorage.setItem(claveCola, JSON.stringify(c)); }, [claveCola]);
  const aCola = (p: Pendiente) => { let c: Pendiente[] = []; try { c = JSON.parse(localStorage.getItem(claveCola) ?? "[]"); } catch { /* vacía */ } guardarCola([...c, p]); };

  const intentarCola = useCallback(async () => {
    const c: Pendiente[] = JSON.parse(localStorage.getItem(claveCola) ?? "[]");
    if (!c.length) return;
    const quedan: Pendiente[] = [];
    for (const p of c) {
      try { const r = await enviarEstacion(estacion, p.atletaId, p.env); if (r.sinAcceso) quedan.push(p); setEnLinea(true); }
      catch { quedan.push(p); setEnLinea(false); }
    }
    guardarCola(quedan);
  }, [claveCola, estacion, guardarCola]);
  useEffect(() => { const t = setInterval(intentarCola, 8000); return () => clearInterval(t); }, [intentarCola]);

  const elegir = (i: number) => {
    setSel(i); setError(null); setSd(false); setBusca("");
    const u = lista[i]?.ultimo ?? null;
    setCaps([aTexto(u, 0), aTexto(u, 1)]);
    setTimeout(() => primerCampo.current?.focus(), 50);
  };

  const enviar = async (sinDato: string | null = null) => {
    if (!actual) return;
    const env: EnvioEstacion = { capturas: caps.map((c) => Object.fromEntries(e.campos.map((k) => [k.clave, aValor(c[k.clave])]))), sinDato };
    const problema = revisarEnvio(e, env);
    if (problema) { setError(problema); return; }
    setError(null);
    // Se marca al momento y se pasa al siguiente sin esperar a la red.
    const nueva = lista.map((a, i) => (i === sel ? { ...a, capturado: true, ultimo: env } : a));
    setLista(nueva);
    const sig = nueva.findIndex((a, i) => i > sel && !a.capturado && enGrupo(a));
    const destino = sig >= 0 ? sig : sel;
    setSel(destino); setSd(false);
    setCaps([aTexto(nueva[destino]?.ultimo ?? null, 0), aTexto(nueva[destino]?.ultimo ?? null, 1)]);
    try {
      const r = await enviarEstacion(estacion, actual.atletaId, env);
      setEnLinea(true);
      if (r.error) {
        if (r.sinAcceso) aCola({ atletaId: actual.atletaId, env });
        setError(`${actual.nombre}: ${r.error}`);
        if (!r.sinAcceso) setLista((l) => l.map((a) => (a.atletaId === actual.atletaId ? { ...a, capturado: false } : a)));
      }
    } catch {
      setEnLinea(false);
      aCola({ atletaId: actual.atletaId, env });
    }
  };

  const visibles = lista.filter(enGrupo);
  const hechos = visibles.filter((a) => a.capturado).length;
  const cambiarGrupo = (g: string) => {
    setGrupo(g);
    if (estacion !== "medidas") localStorage.setItem(claveGrupo, g);
    const i = lista.findIndex((a) => (g === "Todos" || (a.grupo ?? SIN_GRUPO) === g) && !a.capturado);
    if (i >= 0) elegir(i);
  };
  const campo = (i: number, k: (typeof e.campos)[number], primero: boolean) => (
    <div key={`${i}-${k.clave}`} className="flex flex-1 items-center gap-2">
      <input
        ref={primero ? primerCampo : undefined}
        inputMode="decimal" autoComplete="off" aria-label={`${k.etiqueta} captura ${i + 1}`}
        value={caps[i]?.[k.clave] ?? ""}
        onChange={(ev) => setCaps((c) => c.map((x, j) => (j === i ? { ...x, [k.clave]: ev.target.value } : x)))}
        className="campo h-20 min-w-0 flex-1 text-4xl font-black placeholder:text-base placeholder:font-semibold"
        placeholder={e.campos.length > 1 ? k.etiqueta : ""}
      />
      <span className="w-12 text-sm text-suave">{k.unidad}</span>
      {e.dosCapturas && (
        <button type="button" title="Falla (cuenta como intento)" onClick={() => setCaps((c) => c.map((x, j) => (j === i ? { ...x, [k.clave]: x[k.clave] === "F" ? "" : "F" } : x)))}
          className={`h-12 w-12 rounded-lg border text-sm font-bold ${caps[i]?.[k.clave] === "F" ? "border-bajo text-bajo" : "border-borde text-suave"}`}>F</button>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-fondo">
      <div className="flex items-center gap-4 border-b-2 border-marca px-5 py-3">
        <Link href="/field" className="text-sm text-suave">◀ Estaciones</Link>
        <span className="titulo text-2xl italic">{e.nombre.toUpperCase()}</span>
        <span className={`ml-auto flex items-center gap-2 text-sm font-bold ${enLinea && !cola.length ? "text-marca" : "text-normal"}`}>
          <span className={`h-2.5 w-2.5 rounded-full ${enLinea && !cola.length ? "bg-marca" : "bg-[var(--color-normal)]"}`} />
          {enLinea && !cola.length ? "En línea" : `Sin señal · ${cola.length} por enviar`}
        </span>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="w-[38%] overflow-y-auto border-r border-borde bg-tarjeta">
          <p className="px-5 pb-2 pt-3 text-xs font-bold tracking-widest text-suave">LISTA{grupo !== "Todos" ? ` · ${grupo}` : ""} · {hechos} de {visibles.length}</p>
          {hayGrupos && (
            <div className="flex flex-wrap gap-2 px-4 pb-3">
              {[...grupos, "Todos"].map((g) => {
                const n = g === "Todos" ? lista.length : lista.filter((a) => (a.grupo ?? SIN_GRUPO) === g).length;
                return (
                  <button key={g} onClick={() => cambiarGrupo(g)}
                    className={`rounded-lg px-3 py-2 text-sm font-bold ${grupo === g ? "bg-marca text-fondo" : "border border-borde text-suave"}`}>
                    {g} <span className="num opacity-70">{n}</span>
                  </button>
                );
              })}
            </div>
          )}
          {e.codigo === "medidas" && (
            <div className="px-4 pb-2">
              <input value={busca} onChange={(ev) => setBusca(ev.target.value)} placeholder="🔍 Buscar nombre o folio" autoComplete="off"
                className="campo h-12 text-lg" aria-label="Buscar atleta" />
            </div>
          )}
          {lista.length === 0 && <p className="px-5 text-suave">No hay inscritos pagados.</p>}
          {lista.map((a, i) => enGrupo(a) && (!busca.trim() || coincide(a, busca)) && (
            <button key={a.atletaId} onClick={() => elegir(i)}
              className={`flex w-full items-center gap-3 border-b border-borde px-5 py-3 text-left text-lg ${i === sel ? "bg-marca text-fondo" : a.capturado ? "text-suave" : ""}`}>
              <span className="num w-12 font-extrabold">#{String(a.folio).padStart(2, "0")}</span>
              <span className="flex-1 truncate font-semibold">{a.nombre}</span>
              <span className="text-xs font-bold">{posCorta(a.posicion)}</span>
              <span className="w-6 text-right font-black">{i === sel ? "▶" : a.capturado ? "✓" : ""}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-1 flex-col justify-center gap-6 overflow-y-auto px-10 py-6">
          {actual ? (
            <>
              <div className="titulo text-4xl italic"><span className="mr-3 text-oro">#{String(actual.folio).padStart(2, "0")}</span>{actual.nombre.toUpperCase()}</div>
              {(e.dosCapturas ? [0, 1] : [0]).map((i) => (
                <div key={i} className="flex flex-col gap-2">
                  <span className="text-lg font-extrabold text-suave">{e.dosCapturas ? `CAPTURA ${i + 1}` : "MEDIDAS"}</span>
                  <div className={`flex gap-3 ${e.campos.length > 2 ? "flex-wrap" : ""}`}>
                    {e.campos.map((k, j) => (e.campos.length > 2
                      ? <div key={k.clave} className="basis-[48%]"><span className="text-xs text-suave">{k.etiqueta}</span>{campo(i, k, i === 0 && j === 0)}</div>
                      : campo(i, k, i === 0 && j === 0)))}
                  </div>
                </div>
              ))}
              {error && <p className="text-lg font-bold text-bajo">{error}</p>}
              <button onClick={() => enviar()} className="btn btn-marca h-20 text-3xl font-black">ENVIAR ▶</button>
              {!sd ? (
                <button onClick={() => setSd(true)} className="text-center text-suave underline">Sin dato / no se presentó</button>
              ) : (
                <div className="flex flex-wrap justify-center gap-2">
                  {MOTIVOS_SD.map((m) => <button key={m} onClick={() => enviar(m)} className="btn btn-sec">{m}</button>)}
                  <button onClick={() => setSd(false)} className="btn text-suave">Cancelar</button>
                </div>
              )}
            </>
          ) : <p className="text-suave">Elige un atleta de la lista.</p>}
        </div>
      </div>
    </div>
  );
}
