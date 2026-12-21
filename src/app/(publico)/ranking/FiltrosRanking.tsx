"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

const ICONO_MEDIDA: Record<string, string> = { estatura: "📏", peso: "⚖️", brazo: "💪", mano: "✋", wingspan: "↔️" };

type Op = { id: number; nombre: string; liga_id?: number };
type Valores = { prueba: string; medida: string; posicion: string; liga: string; equipo: string };

/** Filtros del Ranking por prueba: se aplican solos al cambiar (sin filtro por día, Checo 2026-12-10). */
export function FiltrosRanking({ v, total, medidas, pruebas, posiciones, ligas, equipos, colores }: {
  v: Valores; total: number; medidas: readonly { codigo: string; nombre: string }[]; pruebas: { codigo: string; nombre: string; area: string }[];
  posiciones: { codigo: string; nombre: string }[]; ligas: Op[]; equipos: Op[]; colores: Record<string, string>;
}) {
  const router = useRouter();
  const [cargando, startTransition] = useTransition();
  const ir = (cambio: Partial<Valores>) => {
    const n = { ...v, ...cambio };
    if (cambio.liga !== undefined) n.equipo = "";
    const qs = new URLSearchParams(Object.entries(n).filter(([, x]) => x));
    startTransition(() => router.replace(`/ranking?${qs}`, { scroll: false }));
  };
  const hay = v.posicion || v.liga || v.equipo;
  const sel = "campo appearance-auto";
  return (
    <div className="tarjeta mb-4 p-4">
      <p className="mb-2 text-[11px] font-extrabold tracking-widest text-suave">PRUEBAS</p>
      <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Prueba">
        {pruebas.map((p) => {
          const activa = p.codigo === v.prueba;
          const c = colores[p.area];
          return (
            <button key={p.codigo} type="button" role="tab" aria-selected={activa} onClick={() => ir({ prueba: p.codigo, medida: "" })}
              className="rounded-full border px-3 py-1.5 text-sm font-bold transition-colors"
              style={activa ? { background: c, borderColor: c, color: "#0f172a" } : { borderColor: "var(--color-borde)", color: c }}>
              {p.nombre}
            </button>
          );
        })}
      </div>
      <p className="mb-2 flex items-center gap-2 text-[11px] font-extrabold tracking-widest text-suave">MEDIDAS <span className="rounded px-1.5 text-[9px] tracking-wider text-fondo" style={{ background: "var(--color-oro)" }}>NUEVO</span></p>
      <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Medida">
        {medidas.map((m) => {
          const activa = m.codigo === v.medida;
          return (
            <button key={m.codigo} type="button" role="tab" aria-selected={activa} onClick={() => ir({ medida: m.codigo, prueba: "" })}
              className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-bold transition-colors"
              style={activa ? { background: "#e2e8f0", borderColor: "#e2e8f0", color: "#0f172a" } : { background: "var(--color-fondo)", borderColor: "var(--color-borde)", color: "#e2e8f0" }}>
              <span aria-hidden>{ICONO_MEDIDA[m.codigo]}</span>{m.nombre}
            </button>
          );
        })}
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <select aria-label="Posición" value={v.posicion} onChange={(e) => ir({ posicion: e.target.value })} className={sel}>
          <option value="">Todas las posiciones</option>{posiciones.map((p) => <option key={p.codigo} value={p.codigo}>{p.codigo.replace("OL_", "OL ")} · {p.nombre}</option>)}
        </select>
        <select aria-label="Liga" value={v.liga} onChange={(e) => ir({ liga: e.target.value })} className={sel}>
          <option value="">Todas las ligas</option>{ligas.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
        </select>
        <select aria-label="Equipo" value={v.equipo} onChange={(e) => ir({ equipo: e.target.value })} className={sel}>
          <option value="">Todos los equipos</option>{equipos.filter((x) => !v.liga || String(x.liga_id) === v.liga).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
        </select>
      </div>
      <p className="mt-3 text-sm text-suave">{cargando ? "Buscando…" : `${total} ${total === 1 ? "atleta" : "atletas"}`}
        {hay && <button type="button" onClick={() => ir({ posicion: "", liga: "", equipo: "" })} className="ml-3 font-semibold text-marca hover:underline">Quitar filtros</button>}</p>
    </div>
  );
}
