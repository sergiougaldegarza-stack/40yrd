"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Play } from "lucide-react";
import { CONTENIDO } from "@/lib/footballIq/contenido";
import { NIVELES, POSICIONES, type NombreNivel } from "@/lib/footballIq/niveles";
import { DIAGRAMA_GAPS, FORMACIONES, JUGADAS_MUESTRA } from "@/lib/footballIq/formaciones";
import { TarjetaDiagrama } from "@/components/footballIq/Campo";
import { TarjetasJugadas, type Jugada } from "@/components/footballIq/TarjetasJugadas";

type Vista = "inicio" | "posicion" | "carreras" | "playbook" | "glosario";
const VISTAS: { v: Vista; t: string }[] = [
  { v: "inicio", t: "Inicio" }, { v: "posicion", t: "Por posición" }, { v: "carreras", t: "Carreras" },
  { v: "playbook", t: "Playbook" }, { v: "glosario", t: "Glosario" },
];
const SECCIONES = ["Formaciones y gaps", "Rutas de pase", "Rutas de carrera", "Coberturas", "Playbook", "Evaluación", "Score"];
/** Del Playbook en texto quedan las partes que no son la lista de jugadas (mezclas, señales, defensas). */
const playbookTexto = CONTENIDO.playbook.slice(CONTENIDO.playbook.indexOf("<h2>Cómo se mezclan"));
type Pregunta = (typeof CONTENIDO.preguntas)[number];

function Html({ h }: { h: string }) {
  // Contenido propio de 40 YRD, generado en el servidor de desarrollo (no viene de usuarios).
  return <div className="iq-html" dangerouslySetInnerHTML={{ __html: h }} />;
}

function Tarjeta({ n, titulo, abierta, onToggle, children }: { n: number; titulo: string; abierta: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section className="tarjeta overflow-hidden">
      <button type="button" onClick={onToggle} aria-expanded={abierta} className="flex w-full items-center gap-3 p-4 text-left">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-marca/15 text-lg font-black text-marca">{n}</span>
        <span className="flex-1 text-base font-bold">{titulo}</span>
        <ChevronDown size={20} className={`shrink-0 text-suave transition-transform ${abierta ? "rotate-180" : ""}`} />
      </button>
      {abierta && <div className="border-t border-borde px-4 pb-4">{children}</div>}
    </section>
  );
}

function Niveles() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {NIVELES.map((n) => (
        <div key={n.nombre} className="tarjeta flex flex-col items-center p-3 text-center" style={{ borderTop: `3px solid ${n.color}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={n.escudo} alt={`Escudo Football IQ, nivel ${n.nombre}`} className="h-16 w-16" />
          <b className="mt-1" style={{ color: n.color }}>{n.nombre}</b>
          <span className="num text-xs text-suave">Score {n.rango}</span>
        </div>
      ))}
    </div>
  );
}

function Evaluacion() {
  return (
    <div className="iq-html">
      <ul>
        <li>Hay una evaluación por nivel, con 10 jugadas al azar.</li>
        <li>La jugada se pausa y tocas la respuesta antes de que se acabe el tiempo.</li>
        <li>Se aprueba con 70 y al aprobar se abre el siguiente nivel.</li>
      </ul>
      <div className="iq-tabla"><table>
        <thead><tr><th>Nivel</th><th>Segundos por jugada</th></tr></thead>
        <tbody>{NIVELES.map((n) => <tr key={n.nombre}><td>{n.nombre}</td><td className="num">{n.segundos}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}

function Score() {
  return (
    <div className="iq-html">
      <p>Tu Score es tu Football IQ, de 0 a 100. Cada evaluación aprobada suma puntos: 80 % por aciertos y 20 % por rapidez, que solo cuenta en las respuestas correctas. Las prácticas sirven para entrenar y no suman.</p>
      <div className="iq-tabla"><table>
        <thead><tr><th>Nivel</th><th>Score</th><th>Puntos que aporta su evaluación</th></tr></thead>
        <tbody>{NIVELES.map((n) => <tr key={n.nombre}><td style={{ color: n.color }}>{n.nombre}</td><td className="num">{n.rango}</td><td className="num">Hasta {n.puntos}</td></tr>)}</tbody>
      </table></div>
      <p>Ejemplo: 90 % en Infantil da 18 puntos y 80 % en Juvenil da 24. El Score es 42, nivel Juvenil. Para llegar a PRO se necesitan 86 puntos.</p>
      <p>Tu escudo enciende una barra por cada nivel que alcanzas y toma el color del último.</p>
      <div className="mt-3"><Niveles /></div>
    </div>
  );
}

/** Práctica con preguntas de la posición y el tiempo de cada nivel. No suma al Score. */
function Practica({ pos }: { pos: string }) {
  const [nivel, setNivel] = useState<NombreNivel>("Infantil");
  return (
    <div>
      <p className="mb-3 mt-3 text-sm text-suave">Práctica: contesta antes de que se acabe el tiempo. No suma a tu Score.</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {NIVELES.map((n) => (
          <button key={n.nombre} type="button" onClick={() => setNivel(n.nombre)} aria-pressed={nivel === n.nombre}
            className={`rounded-lg border-2 px-3 py-1.5 text-sm font-bold ${nivel === n.nombre ? "text-fondo" : "border-borde"}`}
            style={nivel === n.nombre ? { background: n.color, borderColor: n.color } : undefined}>{n.nombre} · {n.segundos} s</button>
        ))}
      </div>
      <Ronda key={`${pos}-${nivel}`} pos={pos} nivel={nivel} />
    </div>
  );
}

function Ronda({ pos, nivel }: { pos: string; nivel: NombreNivel }) {
  const banco = (CONTENIDO.preguntas as readonly Pregunta[]).filter((p) => p.posicion === pos && p.nivel === nivel);
  const [k, setK] = useState(0);
  const [elegida, setElegida] = useState<number | null>(null);
  const [aciertos, setAciertos] = useState(0);
  const [resta, setResta] = useState(1);
  const limite = NIVELES.find((n) => n.nombre === nivel)!.segundos;
  const inicio = useRef(0);
  const p = banco[k];
  const terminado = k >= banco.length;

  useEffect(() => {
    if (!p || elegida !== null) return;
    inicio.current = performance.now();
    const id = setInterval(() => {
      const r = 1 - (performance.now() - inicio.current) / (limite * 1000);
      setResta(Math.max(0, r));
      if (r <= 0) { setElegida(-1); clearInterval(id); }
    }, 50);
    return () => clearInterval(id);
  }, [p, elegida, limite]);

  const responder = (i: number) => {
    if (elegida !== null) return;
    setElegida(i);
    if (i === p.correcta) setAciertos((a) => a + 1);
  };

  return (
    <div>
      {banco.length === 0 ? <p className="text-sm text-suave">Pronto habrá preguntas de este nivel.</p> : terminado ? (
        <div className="rounded-xl border border-marca/40 bg-marca/5 p-4">
          <p className="text-lg font-black">{aciertos} de {banco.length} correctas</p>
          <button type="button" className="btn btn-sec mt-3" onClick={() => { setK(0); setElegida(null); setAciertos(0); }}>Repetir</button>
        </div>
      ) : (
        <div className="rounded-xl border border-borde p-4">
          <div className="mb-3 h-1.5 overflow-hidden rounded bg-borde"><i className="block h-full bg-oro" style={{ width: `${(elegida === null ? resta : 0) * 100}%` }} /></div>
          <p className="mb-3 text-base font-semibold">{p.situacion}</p>
          <div className="flex flex-col gap-2">
            {p.opciones.map((o, i) => {
              const marca = elegida === null ? "border-borde hover:border-marca" : i === p.correcta ? "border-excelente bg-excelente/15" : i === elegida ? "border-bajo bg-bajo/15" : "border-borde opacity-60";
              return <button key={o} type="button" onClick={() => responder(i)} className={`rounded-lg border-2 px-3 py-2 text-left text-sm font-semibold ${marca}`}>{"abc"[i]}) {o}</button>;
            })}
          </div>
          {elegida !== null && (
            <div className="mt-3">
              <p className={`text-sm font-bold ${elegida === p.correcta ? "text-excelente" : "text-bajo"}`}>{elegida === p.correcta ? "✓ Correcto" : elegida === -1 ? "Se acabó el tiempo" : "No es la mejor opción"}</p>
              <p className="text-sm text-suave">{p.explicacion}</p>
              <button type="button" className="btn btn-marca mt-3" onClick={() => { setElegida(null); setK((x) => x + 1); }}>Siguiente</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Las 30 jugadas de una posición, con sus datos del Playbook. */
function jugadasDe(pos: string): Jugada[] {
  const lista = (CONTENIDO.lista30 as Record<string, Record<string, readonly string[]>>)[pos] ?? {};
  const todas = CONTENIDO.jugadas as readonly Jugada[];
  return Object.entries(lista).flatMap(([nivel, nombres]) => nombres.map((n) => todas.find((j) => j.nombre.toLowerCase() === n.toLowerCase()) ?? { nivel, nombre: n, desde: "", contra: "", reconoce: "", quien: "" })).map((j) => ({ ...j }));
}

function MuestraJugadas() {
  return (
    <div className="mt-3 grid gap-3 lg:grid-cols-2">
      {JUGADAS_MUESTRA.map((d) => <TarjetaDiagrama key={d.nombre} d={d} />)}
    </div>
  );
}

function Posicion({ pos, abierta, setAbierta }: { pos: string; abierta: number | null; setAbierta: (n: number | null) => void }) {
  const qb = CONTENIDO.qb as Record<string, string>;
  const otras = CONTENIDO.posiciones as Record<string, string>;
  const jugadas = (CONTENIDO.jugadas30 as Record<string, string>)[pos];
  const alternar = (n: number) => setAbierta(abierta === n ? null : n);
  const cuerpo = (n: number) => {
    if (n === 6) return <><Evaluacion /><Practica pos={pos} /></>;
    if (n === 7) return <Score />;
    if (pos === "QB") {
      const h = qb[Object.keys(qb)[n - 1]];
      return (
        <>
          {n === 1 && <div className="mt-3"><TarjetaDiagrama d={DIAGRAMA_GAPS} zoom /></div>}
          {n === 5 && (
            <>
              <h3 className="mb-1 mt-3 font-black text-marca">Tus 30 jugadas</h3>
              <p className="mb-3 text-xs text-suave">Toca una jugada para verla en grande.</p>
              <TarjetasJugadas jugadas={jugadasDe(pos)} />
              <div className="mt-5" />
            </>
          )}
          <Html h={h} />
          {n === 1 && (
            <div className="mt-2 flex flex-col gap-5">
              {NIVELES.map((nv) => (
                <div key={nv.nombre}>
                  <h4 className="mb-2 text-sm font-black" style={{ color: nv.color }}>{nv.nombre}</h4>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {FORMACIONES.filter((f) => f.nivel === nv.nombre).map((f) => <TarjetaDiagrama key={f.nombre} d={f} />)}
                  </div>
                </div>
              ))}
            </div>
          )}
          {n === 4 && (
            <a href="/football-iq/jugada.html#jugada" className="btn btn-marca mt-2"><Play size={16} /> Jugar: ¿Cover 2 o Cover 3?</a>
          )}

        </>
      );
    }
    return null;
  };
  if (pos !== "QB") {
    return (
      <div className="flex flex-col gap-3">
        <Tarjeta n={1} titulo="Las 5 secciones por nivel" abierta={abierta === 1} onToggle={() => alternar(1)}><Html h={otras[pos] ?? ""} /></Tarjeta>
        <Tarjeta n={2} titulo="Tus 30 jugadas" abierta={abierta === 2} onToggle={() => alternar(2)}><Html h={jugadas ?? ""} /></Tarjeta>
        <Tarjeta n={3} titulo="Evaluación y práctica" abierta={abierta === 3} onToggle={() => alternar(3)}><Evaluacion /><Practica pos={pos} /></Tarjeta>
        <Tarjeta n={4} titulo="Score" abierta={abierta === 4} onToggle={() => alternar(4)}><Score /></Tarjeta>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {SECCIONES.map((t, i) => <Tarjeta key={t} n={i + 1} titulo={t} abierta={abierta === i + 1} onToggle={() => alternar(i + 1)}>{cuerpo(i + 1)}</Tarjeta>)}
    </div>
  );
}

export function FootballIQ() {
  const [vista, setVista] = useState<Vista>("inicio");
  const [pos, setPos] = useState("QB");
  const [abierta, setAbierta] = useState<number | null>(null);
  // Regreso desde la jugada de práctica: #QB-4 abre esa sección.
  useEffect(() => {
    const m = location.hash.match(/^#([A-Z]+)-(\d)$/);
    if (!m) return;
    const id = requestAnimationFrame(() => { setVista("posicion"); setPos(m[1]); setAbierta(Number(m[2])); });
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className="flex flex-col gap-4">
      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Secciones de Football IQ">
        {VISTAS.map(({ v, t }) => (
          <button key={v} type="button" onClick={() => setVista(v)} aria-pressed={vista === v}
            className={`shrink-0 rounded-lg border px-4 py-2 text-sm font-bold ${vista === v ? "border-marca bg-marca text-fondo" : "border-borde"}`}>{t}</button>
        ))}
      </nav>

      {vista === "inicio" && (
        <>
          <Niveles />
          <section className="tarjeta p-5"><Html h={CONTENIDO.inicio} /></section>
          <button type="button" className="btn btn-marca self-start" onClick={() => { setVista("posicion"); setPos("QB"); }}>Empieza con tu posición</button>
        </>
      )}

      {vista === "posicion" && (
        <>
          <div className="flex flex-wrap gap-2">
            {POSICIONES.map((p) => (
              <button key={p.codigo} type="button" onClick={() => { setPos(p.codigo); setAbierta(null); }} aria-pressed={pos === p.codigo} title={p.nombre}
                className={`num min-w-12 rounded-lg border-2 px-3 py-1.5 font-black ${pos === p.codigo ? "border-marca bg-marca text-fondo" : "border-borde hover:border-marca"}`}>{p.codigo}</button>
            ))}
          </div>
          <h2 className="text-xl font-black">{POSICIONES.find((p) => p.codigo === pos)?.nombre}</h2>
          <Posicion pos={pos} abierta={abierta} setAbierta={setAbierta} />
        </>
      )}

      {vista === "carreras" && <section className="tarjeta p-5"><Html h={CONTENIDO.carreras} /></section>}
      {vista === "playbook" && <section className="tarjeta p-5"><p className="mb-3 text-xs text-suave">Toca una jugada para verla en grande.</p><TarjetasJugadas jugadas={[...(CONTENIDO.jugadas as readonly Jugada[])]} /><div className="mt-6"><Html h={playbookTexto} /></div></section>}
      {vista === "glosario" && <section className="tarjeta p-5"><Html h={CONTENIDO.glosario} /></section>}
    </div>
  );
}
