"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Lock, Play, RotateCcw, X } from "lucide-react";
import { VerDibujo } from "./Campo";
import { NIVELES, type NombreNivel } from "@/lib/footballIq/niveles";
import { ACREDITA, POR_INTENTO, barajar, dibujoBanco, fijo, type Leccion, type Nivel, type Pregunta } from "@/lib/footballIq/recorrido";
import { cargarAvance, iniciarIntento, leccionHecha, preguntaVisible, responder, traerDelAparato, type AvanceCuenta, type Ref } from "@/app/(publico)/football-iq/acciones";
import type { Resumen } from "@/lib/footballIq/evaluacion.server";
import type { Blanco } from "@/lib/footballIq/dibujosInfantil";

/** Avance: en la cuenta si hay sesión (lo escribe el servidor); si no, en este aparato. */
type Avance = { hechas: string[]; acreditados: string[]; mejor: Record<string, number>; usadas: Record<string, string[]>; puntos: Record<string, number> };
const VACIO: Avance = { hechas: [], acreditados: [], mejor: {}, usadas: {}, puntos: {} };
/** Score aprobado: cada nivel vale sus puntos (20/30/35/15); 80 % aciertos y 20 % rapidez; cuenta el mejor intento. */
const puntosIntento = (n: NombreNivel, aciertos: number, rapidez: number) => info(n).puntos * (0.8 * aciertos + 0.2 * rapidez);
/** Solo suman los niveles acreditados (los rangos del Score van por nivel). */
const scoreTotal = (a: Avance) => a.acreditados.reduce((x, n) => x + (a.puntos?.[n] ?? 0), 0);
const EMPTY: string[] = [];
const deCuenta = (c: AvanceCuenta): Avance => ({
  hechas: c.hechas, usadas: c.usadas,
  acreditados: NIVELES.map((n) => n.nombre).filter((n) => c.niveles.some((x) => x.nivel === n && x.acreditado)),
  mejor: Object.fromEntries(c.niveles.map((x) => [x.nivel, x.mejor])), puntos: Object.fromEntries(c.niveles.map((x) => [x.nivel, x.puntos])),
});
const fmt = (x: number) => (Math.round(x * 10) / 10).toLocaleString("es-MX");
function leer(clave: string): Avance {
  try { return { ...VACIO, ...JSON.parse(localStorage.getItem(clave) ?? "{}") }; } catch { return VACIO; }
}
const info = (n: NombreNivel) => NIVELES.find((x) => x.nombre === n)!;
const lecciones = (nv: Nivel) => nv.etapas.flatMap((e) => e.lecciones);

// ——— palabras que se tocan ———
const sinAcento = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** De "guardia (G)" salen "guardia" y "G"; se aceptan plurales. */
function formas(termino: string) {
  const m = termino.match(/^(.*?)\s*\(([^)]+)\)$/);
  return (m ? [m[1], m[2]] : [termino]).filter((f) => f.length > 1);
}
function Texto({ t, terminos, abrir }: { t: string; terminos: Record<string, string>; abrir: (k: string) => void }) {
  const lista = Object.keys(terminos).flatMap((k) => formas(k).map((f) => ({ f, k }))).sort((a, b) => b.f.length - a.f.length);
  if (!lista.length) return <p className="text-xl font-bold leading-snug">{t}</p>;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?<![\\p{L}])(${lista.map((x) => esc(x.f)).join("|")})(es|s)?(?![\\p{L}])`, "giu");
  const partes: React.ReactNode[] = [];
  let ult = 0, m: RegExpExecArray | null;
  const vistas = new Set<string>();
  while ((m = re.exec(t))) {
    const k = lista.find((x) => sinAcento(x.f) === sinAcento(m![1]))!.k;
    if (vistas.has(k)) continue;
    vistas.add(k);
    partes.push(t.slice(ult, m.index));
    partes.push(<button key={m.index} type="button" onClick={() => abrir(k)} className="font-black text-marca underline decoration-dotted underline-offset-4">{m[0]}</button>);
    ult = m.index + m[0].length;
  }
  partes.push(t.slice(ult));
  return <p className="text-xl font-bold leading-snug">{partes}</p>;
}
function Termino({ k, def, cerrar }: { k: string; def: string; cerrar: () => void }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 p-3" role="dialog" aria-label={k}>
      <div className="mx-auto flex max-w-lg items-start gap-3 rounded-2xl border border-marca bg-tarjeta p-4 shadow-2xl">
        <p className="flex-1 text-base"><b className="text-marca">{k}:</b> {def}</p>
        <button type="button" onClick={cerrar} aria-label="Cerrar" className="rounded-lg border border-borde p-1.5"><X size={18} /></button>
      </div>
    </div>
  );
}

/** Al tocar el dibujo: la opción tocada, o null si no cuenta (avisa sin gastar la respuesta). */
function useToque(p: Pregunta | null | undefined, elegida: number | null, responder: (i: number) => void) {
  const [cuenta, setCuenta] = useState<{ p: Pregunta | null | undefined; n: number }>({ p: null, n: 0 });
  const fallos = cuenta.p === p ? cuenta.n : 0; // se reinicia en cada pregunta
  const setFallos = (f: (n: number) => number) => setCuenta({ p, n: f(fallos) });
  if (!p?.toque || elegida !== null) return { onToca: undefined, aviso: 0, pista: undefined };
  return {
    aviso: fallos,
    // Tras dos toques que no cuentan, se iluminan las partes que sí se pueden tocar.
    pista: fallos >= 2 ? (b: Blanco) => p.toque!(b) !== null : undefined,
    onToca: (b: Blanco) => {
      const txt = p.toque!(b);
      if (txt === null) { setFallos((f) => f + 1); return; }
      setFallos(() => 0);
      responder(p.opciones.indexOf(txt));
    },
  };
}

function Opciones({ p, elegida, responder, aviso = 0 }: { p: Pregunta; elegida: number | null; responder: (i: number) => void; aviso?: number }) {
  if (p.toque) {
    if (elegida === null) return <p className={`rounded-xl border-2 border-dashed px-4 py-3 text-base font-bold ${aviso ? "border-oro text-oro" : "border-marca text-marca"}`}>👆 {aviso >= 2 ? "Toca una de las partes que brillan en el dibujo." : aviso ? "Ese no cuenta. Intenta otra vez." : "Contesta tocando el dibujo."}</p>;
    return <p className={`rounded-xl border-2 px-4 py-3 text-base font-bold ${elegida === p.correcta ? "border-excelente bg-excelente/15" : "border-oro bg-oro/10"}`}>{elegida === p.correcta ? "👆 ¡Ese es!" : `Era: ${p.opciones[p.correcta]}`}</p>;
  }
  return (
    <div className="grid gap-2">
      {p.opciones.map((o, i) => {
        const c = elegida === null ? "border-borde hover:border-marca" : i === p.correcta ? "border-excelente bg-excelente/15" : i === elegida ? "border-oro bg-oro/10" : "border-borde opacity-50";
        return <button key={o} type="button" onClick={() => elegida === null && responder(i)} className={`rounded-xl border-2 px-4 py-3 text-left text-base font-bold ${c}`}>{o}</button>;
      })}
    </div>
  );
}

/** Una lección: pantallas una por una y al final sus preguntas (sin reloj). */
function VerLeccion({ l, color, glosario, salir, terminar }: { l: Leccion; color: string; glosario: Record<string, string>; salir: () => void; terminar: () => void }) {
  const preguntas = useMemo(() => l.preguntas.map(barajar), [l]);
  const pasos = l.pantallas.length + preguntas.length;
  const [k, setK] = useState(0);
  const [termino, setTermino] = useState<string | null>(null);
  const [elegida, setElegida] = useState<number | null>(null);
  const enPregunta = k >= l.pantallas.length;
  const p = enPregunta ? preguntas[k - l.pantallas.length] : null;
  const pant = enPregunta ? null : l.pantallas[k];
  const ultima = k === pasos - 1;
  const ir = (n: number) => { setElegida(null); setK(n); };
  const terminos = { ...glosario, ...l.terminos };
  const toque = useToque(p, elegida, setElegida);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <button type="button" onClick={salir} aria-label="Volver al recorrido" className="rounded-lg border border-borde p-2"><ArrowLeft size={18} /></button>
        <b className="flex-1 leading-tight">{p ? "Pregunta" : l.titulo}</b>{/* el título puede delatar la respuesta */}
        <div className="flex gap-1">{Array.from({ length: pasos }, (_, i) => <i key={i} className="h-2 w-2 rounded-full" style={{ background: i <= k ? color : "#334155" }} />)}</div>
      </div>
      {(pant?.d ?? p?.d) && <div className="rounded-xl bg-[#0b1222] p-1.5"><VerDibujo d={(pant?.d ?? p?.d)!} onToca={toque.onToca} pista={toque.pista} orden={p?.orden} nombres={!p || elegida !== null} /></div>}
      {pant && <Texto t={pant.texto} terminos={terminos} abrir={setTermino} />}
      {p && (
        <>
          <p className="text-xs font-bold uppercase tracking-wide" style={{ color }}>¿Lo viste?</p>
          <p className="text-xl font-black">{p.pregunta}</p>
          <Opciones p={p} elegida={elegida} responder={setElegida} aviso={toque.aviso} />
          {elegida !== null && <p className={`text-sm font-bold ${elegida === p.correcta ? "text-excelente" : "text-oro"}`}>{elegida === p.correcta ? "✓ ¡Bien!" : "Casi."} <span className="font-normal text-suave">{p.porque}</span></p>}
        </>
      )}
      <div className="flex gap-2">
        {k > 0 && <button type="button" className="btn btn-sec" onClick={() => ir(k - 1)}><ArrowLeft size={16} /> Atrás</button>}
        {p && elegida !== null && elegida !== p.correcta
          ? <button type="button" className="btn btn-marca flex-1" onClick={() => setElegida(null)}><RotateCcw size={16} /> Otra vez</button>
          : <button type="button" disabled={!!p && elegida === null} className="btn btn-marca flex-1 disabled:opacity-40" onClick={() => (ultima ? terminar() : ir(k + 1))}>
            {ultima ? "Terminar lección" : "Siguiente"} <ArrowRight size={16} />
          </button>}
      </div>
      {termino && <Termino k={termino} def={terminos[termino]} cerrar={() => setTermino(null)} />}
    </div>
  );
}

/** Evaluación del nivel: 15 preguntas con dibujo y barra de tiempo; la califica el servidor. Nadie reprueba. */
function Evaluacion({ nv, pos, usadas, score, salir, alTerminar, irALeccion }: { nv: Nivel; pos: string; usadas: string[]; score: number; salir: () => void; alTerminar: (r: Resumen & { score: number | null }, ids: string[]) => void; irALeccion: (id: string) => void }) {
  const nf = info(nv.nivel);
  const [preguntas, setPreguntas] = useState<Pregunta[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<Ref | null>(null);
  const cola = useRef<Promise<unknown>>(Promise.resolve()); // una llamada al servidor a la vez
  const [k, setK] = useState(0);
  const [elegida, setElegida] = useState<number | null>(null);
  const [resp, setResp] = useState<{ correcta: number; porque: string } | null>(null);
  const [fin, setFin] = useState<(Resumen & { score: number | null }) | null>(null);
  const [resta, setResta] = useState(1);
  const [usadas0] = useState(usadas); // las del intento anterior, fijas mientras dura este
  const pedir = <T,>(f: () => Promise<T>) => { const pr = cola.current.then(f); cola.current = pr.catch(() => null); return pr; };

  useEffect(() => {
    let vivo = true;
    iniciarIntento(pos, nv.nivel, usadas0).then((r) => {
      if (!vivo) return;
      if ("error" in r) { setError(r.error ?? "No se pudo empezar."); return; }
      ref.current = r.ref;
      setPreguntas(r.preguntas.map((q) => { const { d, toque } = dibujoBanco(q.id); return { ...q, d, toque, correcta: -1, porque: "", orden: Array.isArray(d) && !fijo(d) ? mezclarOrden(d.length) : undefined }; }));
    }).catch(() => vivo && setError("No se pudo empezar. Revisa tu conexión."));
    return () => { vivo = false; };
  }, [pos, nv.nivel, usadas0]);

  const p = preguntas?.[k];
  const contestar = (i: number) => {
    if (!p || elegida !== null) return;
    setElegida(i);
    const kk = k;
    pedir(() => responder(ref.current!, kk, i >= 0 ? p.opciones[i] : null)).then((r) => {
      if (!r || "error" in r) { setError(r?.error ?? "Se perdió la conexión."); return; }
      ref.current = r.ref;
      setResp({ correcta: p.opciones.indexOf(r.correcta), porque: r.porque });
      if (r.fin) { setFin(r.fin); alTerminar(r.fin, preguntas!.map((x) => x.id!)); }
    }).catch(() => setError("Se perdió la conexión."));
  };
  const pc = p && resp ? { ...p, correcta: resp.correcta, porque: resp.porque } : p;
  const toque = useToque(p, elegida, contestar);

  useEffect(() => {
    if (!p || elegida !== null) return;
    let id = 0;
    // El reloj arranca cuando el dibujo y la pregunta ya se ven completos; el servidor toma la hora.
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => {
      const kk = k;
      pedir(() => preguntaVisible(ref.current!, kk)).then((r) => { if (r) ref.current = r; });
      const inicio = performance.now();
      id = window.setInterval(() => {
        const r = 1 - (performance.now() - inicio) / (nf.segundos * 1000);
        setResta(Math.max(0, r));
        if (r <= 0) { clearInterval(id); contestar(-1); }
      }, 100);
    }));
    return () => { cancelAnimationFrame(raf); clearInterval(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, elegida, nf.segundos]);

  if (error) return (
    <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-borde p-5 text-center">
      <p className="font-bold">{error}</p>
      <button type="button" className="btn btn-sec" onClick={salir}><ArrowLeft size={16} /> Volver</button>
    </div>
  );
  if (!preguntas) return <p className="text-sm text-suave">Preparando tu evaluación…</p>;

  if (fin && k >= preguntas.length) {
    const { aciertos: ok, total, acredito } = fin;
    const cuenta: Record<string, number> = {};
    fin.fallas.forEach((f) => (cuenta[f] = (cuenta[f] ?? 0) + 1));
    const repasar = Object.entries(cuenta).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => lecciones(nv).find((l) => l.id === id)).filter(Boolean) as Leccion[];
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border-2 p-5 text-center" style={{ borderColor: nf.color }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {acredito && <img src={nf.escudo} alt={`Escudo ${nf.nombre}`} className="h-24 w-24" />}
        <p className="num text-4xl font-black">{ok} de {total}</p>
        <p className="text-xs text-suave">Resultado de esta evaluación: {Math.round((ok / total) * 100)} %</p>
        <div className="w-full rounded-xl bg-black/30 py-3">
          <p className="text-xs font-bold uppercase tracking-wide text-suave">Tu Score Football IQ</p>
          <p className="num text-6xl font-black leading-none" style={{ color: nf.color }}>{fmt(fin.score ?? score)}<span className="text-xl text-suave"> / 100</span></p>
          <p className="mt-1 text-xs text-suave">{acredito ? "" : `Tus puntos de ${nf.nombre} se suman al acreditar. `}Este intento: {fmt(fin.puntos)} de {nf.puntos} puntos de {nf.nombre}. Cuenta tu mejor intento.</p>
          <p className="mt-1 text-[11px] text-suave">{fin.score === null ? "Se guardó en este aparato. Entra con tu cuenta para guardarlo en tu perfil." : "Guardado en tu cuenta."}</p>
        </div>
        {acredito ? (
          <>
            <p className="text-xl font-black" style={{ color: nf.color }}>¡Acreditaste {nf.nombre}!</p>
            <p className="text-sm text-suave">{nf.nombre === "PRO" ? "Terminaste el recorrido. Todo queda para repasar y para mejorar tu Score." : `Se abrió el siguiente nivel. Lo de ${nf.nombre} queda para repasar cuando quieras.`}</p>
            <button type="button" className="btn btn-marca" onClick={salir}>Ver mi recorrido <ArrowRight size={16} /></button>
          </>
        ) : (
          <>
            <p className="text-xl font-black text-oro">¡Ya casi!{repasar[0] ? ` Repasa «${repasar[0].titulo}» y vuelve a intentarlo.` : " Vuelve a intentarlo."}</p>
            <p className="text-sm text-suave">Te faltan {Math.ceil(ACREDITA * total) - ok} aciertos. Cada intento trae preguntas distintas.</p>
            <div className="flex w-full flex-col gap-2">
              {repasar.map((l) => <button key={l.id} type="button" className="btn btn-marca" onClick={() => irALeccion(l.id)}>Repasar: {l.titulo}</button>)}
              <button type="button" className="btn btn-sec" onClick={salir}><RotateCcw size={16} /> Intentar otra vez</button>
            </div>
          </>
        )}
      </div>
    );
  }
  if (!p || !pc) return <p className="text-sm text-suave">Calificando…</p>;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <button type="button" onClick={salir} aria-label="Salir de la evaluación" className="rounded-lg border border-borde p-2"><ArrowLeft size={18} /></button>
        <b className="flex-1">Evaluación {nf.nombre}</b>
        <span className="num text-sm font-bold text-suave">{k + 1} de {preguntas.length}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded bg-borde"><i className="block h-full rounded bg-oro transition-[width] duration-100" style={{ width: `${(elegida === null ? resta : 0) * 100}%` }} /></div>
      {p.d && <div className="rounded-xl bg-[#0b1222] p-1.5"><VerDibujo d={p.d} onToca={toque.onToca} pista={toque.pista} orden={p.orden} nombres={!!resp} /></div>}
      <p className="text-xl font-black">{p.pregunta}</p>
      {elegida !== null && !resp ? <p className="rounded-xl border-2 border-borde px-4 py-3 text-base font-bold text-suave">Revisando…</p>
        : <Opciones p={pc} elegida={elegida} responder={contestar} aviso={toque.aviso} />}
      {resp && elegida !== null && (
        <>
          <p className={`text-sm font-bold ${elegida === resp.correcta ? "text-excelente" : "text-oro"}`}>{elegida === resp.correcta ? "✓ ¡Bien!" : elegida === -1 ? "Se acabó el tiempo." : "Casi."} <span className="font-normal text-suave">{resp.porque}</span></p>
          <button type="button" className="btn btn-marca" onClick={() => { setElegida(null); setResp(null); setResta(1); setK((x) => x + 1); }}>{k === preguntas.length - 1 ? "Ver resultado" : "Siguiente"} <ArrowRight size={16} /></button>
        </>
      )}
    </div>
  );
}
const mezclarOrden = (n: number) => { const b = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Recorrido por niveles: solo se ve tu nivel; lo hecho queda atrás y lo siguiente se abre al terminar. */
export function Recorrido({ pos, niveles }: { pos: string; niveles: Nivel[] }) {
  const clave = `fiq-avance-${pos}`;
  const [local, setLocal] = useState<Avance>(() => leer(clave));
  // Con sesión, el avance y el Score vienen de la cuenta (los escribe el servidor); sin sesión, del aparato.
  const [enCuenta, setEnCuenta] = useState<AvanceCuenta | null>(null);
  const av: Avance = enCuenta ? deCuenta(enCuenta) : local;
  const guardar = useCallback((f: (a: Avance) => Avance) => setLocal((a) => { const n = f(a); localStorage.setItem(clave, JSON.stringify(n)); return n; }), [clave]);
  const abierto = (n: NombreNivel) => { const i = NIVELES.findIndex((x) => x.nombre === n); return i === 0 || av.acreditados.includes(NIVELES[i - 1].nombre); };
  const ultimoAbierto = (a: Avance) => [...NIVELES].reverse().find((n) => { const i = NIVELES.indexOf(n); return i === 0 || a.acreditados.includes(NIVELES[i - 1].nombre); })!.nombre;
  const [ver, setVer] = useState<NombreNivel>(() => ultimoAbierto(leer(clave)));
  useEffect(() => {
    let vivo = true;
    cargarAvance(pos).then(async (c) => {
      if (!vivo || !c) return;
      const l = leer(clave);
      // Lo que avanzó en este aparato antes de entrar se pasa a su cuenta.
      const falta = l.hechas.some((h) => !c.hechas.includes(h)) || l.acreditados.some((n) => !c.niveles.some((x) => x.nivel === n && x.acreditado));
      const fin = falta ? (await traerDelAparato(pos, { hechas: l.hechas, acreditados: l.acreditados })) ?? c : c;
      if (!vivo) return;
      setEnCuenta(fin); setVer(ultimoAbierto(deCuenta(fin)));
    }).catch(() => null);
    return () => { vivo = false; };
  }, [pos, clave]);
  const [modo, setModo] = useState<{ t: "mapa" } | { t: "leccion"; id: string } | { t: "eval" }>({ t: "mapa" });
  const [intento, setIntento] = useState(0);
  const [abiertaEtapa, setAbiertaEtapa] = useState<string | null>(null);
  const nv = niveles.find((n) => n.nivel === ver);
  const nf = info(ver);
  const todasL = nv ? lecciones(nv) : [];
  const glosario = useMemo(() => Object.assign({}, ...niveles.flatMap((n) => lecciones(n).map((l) => l.terminos))), [niveles]);
  const alTerminar = useCallback((r: Resumen & { score: number | null }, ids: string[]) => {
    if (r.score !== null) cargarAvance(pos).then((c) => c && setEnCuenta(c)).catch(() => null);
    guardar((a) => ({
      ...a, mejor: { ...a.mejor, [ver]: Math.max(a.mejor[ver] ?? 0, r.aciertos / r.total) },
      puntos: { ...a.puntos, [ver]: Math.max(a.puntos?.[ver] ?? 0, r.puntos) },
      usadas: { ...a.usadas, [ver]: ids },
      acreditados: r.acredito && !a.acreditados.includes(ver) ? [...a.acreditados, ver] : a.acreditados,
    }));
  }, [guardar, ver, pos]);
  const terminarLeccion = (id: string) => {
    if (enCuenta) {
      setEnCuenta({ ...enCuenta, hechas: enCuenta.hechas.includes(id) ? enCuenta.hechas : [...enCuenta.hechas, id] });
      leccionHecha(pos, id).then((c) => c && setEnCuenta(c)).catch(() => null);
    }
    // Copia en el aparato también con sesión: si falla la red, no se pierde lo avanzado.
    guardar((a) => ({ ...a, hechas: a.hechas.includes(id) ? a.hechas : [...a.hechas, id] }));
  };
  const muestra = process.env.NEXT_PUBLIC_VERCEL_ENV !== "production";
  const subir = () => window.scrollTo({ top: 0 });

  if (nv && modo.t === "leccion") {
    const l = todasL.find((x) => x.id === modo.id)!;
    return <VerLeccion key={l.id} l={l} color={nf.color} glosario={glosario} salir={() => setModo({ t: "mapa" })}
      terminar={() => { terminarLeccion(l.id); setModo({ t: "mapa" }); subir(); }} />;
  }
  if (nv && modo.t === "eval") {
    return <Evaluacion key={intento} nv={nv} pos={pos} usadas={av.usadas[ver] ?? EMPTY} score={scoreTotal(av)} salir={() => { setModo({ t: "mapa" }); setIntento((x) => x + 1); subir(); }}
      alTerminar={alTerminar} irALeccion={(id) => { setIntento((x) => x + 1); setModo({ t: "leccion", id }); }} />;
  }

  const conContenido = (l: Leccion) => l.pantallas.length > 0;
  const siguiente = todasL.find((l) => conContenido(l) && !av.hechas.includes(l.id) && l.id !== nv?.muestra);
  const etapaActual = nv?.etapas.find((e) => e.lecciones.some((l) => l.id === siguiente?.id))?.titulo;
  const listas = nv ? todasL.filter(conContenido).every((l) => av.hechas.includes(l.id)) : false;
  return (
    <div className="flex flex-col gap-4">
      {(() => {
        const ultimo = [...NIVELES].reverse().find((n) => av.acreditados.includes(n.nombre));
        const total = scoreTotal(av);
        const color = ultimo?.color ?? NIVELES[0].color;
        return (
          <div className="flex items-center gap-4 rounded-2xl border-2 p-3" style={{ borderColor: color, background: `${color}10` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={(ultimo ?? NIVELES[0]).escudo.replace("_chico", "")} alt={ultimo ? `Escudo Football IQ ${ultimo.nombre}` : "Escudo Football IQ"} className={`h-28 w-auto shrink-0 ${ultimo ? "" : "opacity-40 grayscale"}`} />
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-suave">Score Football IQ</p>
              <p className="num text-6xl font-black leading-none" style={{ color }}>{fmt(total)}<span className="text-lg text-suave"> / 100</span></p>
              <p className="mt-1 text-xs text-suave">{ultimo ? `Nivel acreditado: ${ultimo.nombre}${av.mejor[ultimo.nombre] ? ` · mejor evaluación ${Math.round(av.mejor[ultimo.nombre] * 100)} %` : ""}` : "Acredita Infantil para ganar tus primeros puntos."}{enCuenta ? " Guardado en tu cuenta." : ""}</p>
            </div>
          </div>
        );
      })()}
      <div>
        <p className="mb-1.5 text-xs text-suave">Tu camino a la zona de anotación</p>
        <div className="flex overflow-hidden rounded-xl border border-borde">
          {NIVELES.map((n) => {
            const ab = abierto(n.nombre), hecho = av.acreditados.includes(n.nombre), sel = n.nombre === ver;
            return (
              <button key={n.nombre} type="button" disabled={!ab} onClick={() => { setVer(n.nombre); setModo({ t: "mapa" }); }}
                className="flex flex-1 flex-col items-center gap-0.5 border-r border-black/30 py-2 text-[11px] font-black disabled:cursor-not-allowed"
                style={{ background: sel ? n.color : ab ? `${n.color}26` : "#0b4733", color: sel ? "#0b1222" : ab ? n.color : "#64748b" }}>
                {hecho ? <Check size={16} /> : ab ? <Play size={14} /> : <Lock size={14} />}{n.nombre}
              </button>
            );
          })}
          <span className="flex w-9 items-center justify-center bg-[#0d5139] text-[10px] font-black text-white/70">TD</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={nf.escudo} alt="" className="h-12 w-12" />
        <div><h3 className="text-xl font-black" style={{ color: nf.color }}>{nf.nombre}</h3>
          <p className="text-xs text-suave">{av.acreditados.includes(ver) ? `Acreditado · tu mejor resultado: ${Math.round((av.mejor[ver] ?? 0) * 100)} %` : `${todasL.filter((l) => av.hechas.includes(l.id)).length} de ${todasL.length} lecciones`}</p></div>
      </div>

      {nv?.etapas.map((e) => {
        const hechas = e.lecciones.filter((l) => av.hechas.includes(l.id)).length;
        const completa = hechas === e.lecciones.length && e.lecciones.every(conContenido);
        const actual = e.titulo === etapaActual || (nv.muestra && e.lecciones.some((l) => l.id === nv.muestra));
        const abiertaE = abiertaEtapa === e.titulo || (abiertaEtapa === null && actual);
        const empezada = hechas > 0 || actual;
        return (
          <section key={e.titulo} className={`rounded-xl border ${actual ? "" : "border-borde"}`} style={actual ? { borderColor: nf.color } : undefined}>
            <button type="button" disabled={!empezada && !completa} onClick={() => setAbiertaEtapa(abiertaE ? "" : e.titulo)} className="flex w-full items-center gap-3 p-3 text-left disabled:opacity-45">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black" style={{ background: completa ? nf.color : "#1e293b", color: completa ? "#0b1222" : nf.color }}>
                {completa ? <Check size={16} /> : empezada ? `${hechas}/${e.lecciones.length}` : <Lock size={13} />}
              </span>
              <b className="flex-1">{e.titulo}</b>
              {empezada && <ChevronDown size={18} className={`text-suave transition-transform ${abiertaE ? "rotate-180" : ""}`} />}
            </button>
            {abiertaE && (
              <ol className="flex flex-col gap-1.5 px-3 pb-3">
                {e.lecciones.map((l) => {
                  const hecha = av.hechas.includes(l.id), toca = l.id === siguiente?.id || l.id === nv.muestra, ab = (hecha || toca) && conContenido(l);
                  return (
                    <li key={l.id}>
                      <button type="button" disabled={!ab} onClick={() => setModo({ t: "leccion", id: l.id })}
                        className={`flex w-full items-center gap-3 rounded-lg border-2 px-3 py-2.5 text-left ${toca ? "" : "border-transparent bg-white/[.03]"} ${ab ? "" : "opacity-45"}`}
                        style={toca ? { borderColor: nf.color, background: `${nf.color}14` } : undefined}>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full" style={{ background: hecha ? nf.color : "#1e293b", color: hecha ? "#0b1222" : nf.color }}>
                          {hecha ? <Check size={15} /> : ab ? <Play size={12} /> : <Lock size={12} />}
                        </span>
                        <span className="flex-1 text-sm font-bold">{l.titulo}</span>
                        <span className="text-[11px] font-bold" style={{ color: toca ? nf.color : undefined }}>{hecha ? "Repasar" : l.id === nv.muestra ? "Muestra" : toca ? "Empezar" : conContenido(l) ? "" : "Próximamente"}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        );
      })}

      {nv && nv.evaluacion && (
        <button type="button" disabled={!listas} onClick={() => setModo({ t: "eval" })}
          className={`flex w-full items-center gap-3 rounded-xl border-2 border-dashed p-3 text-left ${listas ? "" : "opacity-45"}`} style={{ borderColor: listas ? nf.color : undefined }}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-oro/20 text-oro">{listas ? "★" : <Lock size={14} />}</span>
          <span className="flex-1"><b className="block">Evaluación de {nf.nombre}</b><span className="text-xs text-suave">{POR_INTENTO} preguntas · acreditas con {Math.ceil(ACREDITA * POR_INTENTO)} aciertos</span></span>
          {listas && <span className="text-xs font-bold text-oro">{av.acreditados.includes(ver) ? "Otra vez" : "Presentar"}</span>}
        </button>
      )}
      {nv && !nv.evaluacion && <p className="rounded-xl border-2 border-dashed border-borde p-3 text-sm text-suave">Próximamente: más lecciones y la evaluación de {nf.nombre}.</p>}
      {!nv && <p className="text-sm text-suave">Próximamente.</p>}

      {muestra && !enCuenta && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-lg border border-dashed border-borde p-2 text-xs text-suave">
          <span className="w-full">Solo en la vista previa:</span>
          <button type="button" className="underline" onClick={() => guardar((a) => ({ ...a, hechas: [...new Set([...a.hechas, ...lecciones(niveles[0]).map((l) => l.id)])] }))}>Marcar lecciones de Infantil como vistas</button>
          <button type="button" className="underline" onClick={() => { guardar((a) => ({ ...a, hechas: [...new Set([...a.hechas, ...lecciones(niveles[0]).map((l) => l.id)])], acreditados: [...new Set([...a.acreditados, "Infantil"])], mejor: { ...a.mejor, Infantil: a.mejor.Infantil ?? 0.87 }, puntos: { ...a.puntos, Infantil: a.puntos?.Infantil ?? puntosIntento("Infantil", 0.87, 0.6) } })); setVer("Juvenil"); setAbiertaEtapa(null); }}>Ver cómo se abre Juvenil</button>
          <button type="button" className="underline" onClick={() => { guardar(() => VACIO); setVer("Infantil"); setAbiertaEtapa(null); }}>Empezar de cero</button>
        </div>
      )}
    </div>
  );
}
