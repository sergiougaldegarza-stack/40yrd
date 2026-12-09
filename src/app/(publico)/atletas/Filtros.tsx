"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Search, ArrowUpDown } from "lucide-react";

type Op = { id: number; nombre: string; liga_id?: number };
type Valores = { nombre: string; liga: string; categoria: string; equipo: string; posicion: string; orden: string };

/** Filtros de Atletas: se aplican solos al cambiar, sin botón. */
export function Filtros({ v, total, ligas, categorias, equipos, posiciones }: {
  v: Valores; total: number; ligas: Op[]; categorias: Op[]; equipos: Op[]; posiciones: { codigo: string; nombre: string }[];
}) {
  const router = useRouter();
  const [cargando, startTransition] = useTransition();
  const ir = (cambio: Partial<Valores>) => {
    const n = { ...v, ...cambio };
    if (cambio.liga !== undefined) { n.categoria = ""; n.equipo = ""; }
    const qs = new URLSearchParams(Object.entries(n).filter(([k, x]) => x && !(k === "orden" && x === "puntos")));
    startTransition(() => router.replace(`/atletas${qs.size ? `?${qs}` : ""}`, { scroll: false }));
  };
  const deLiga = (xs: Op[]) => xs.filter((x) => !v.liga || String(x.liga_id) === v.liga);
  const hay = v.nombre || v.liga || v.categoria || v.equipo || v.posicion;
  const sel = "campo appearance-auto";
  return (
    <div className="tarjeta mb-4 p-4">
      <div className="grid gap-3 md:grid-cols-2">
        <label className="relative block">
          <span className="sr-only">Nombre</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-suave" aria-hidden />
          <input defaultValue={v.nombre} placeholder="Buscar por nombre…" className="campo" style={{ paddingLeft: "2.25rem" }}
            onKeyDown={(e) => { if (e.key === "Enter") ir({ nombre: e.currentTarget.value.trim() }); }}
            onBlur={(e) => { if (e.currentTarget.value.trim() !== v.nombre) ir({ nombre: e.currentTarget.value.trim() }); }} />
        </label>
        <select aria-label="Liga" value={v.liga} onChange={(e) => ir({ liga: e.target.value })} className={sel}>
          <option value="">Todas las ligas</option>{ligas.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
        </select>
        <select aria-label="Equipo" value={v.equipo} onChange={(e) => ir({ equipo: e.target.value })} className={sel}>
          <option value="">Todos los equipos</option>{deLiga(equipos).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
        </select>
        <select aria-label="Categoría" value={v.categoria} onChange={(e) => ir({ categoria: e.target.value })} className={sel}>
          <option value="">Todas las categorías</option>{deLiga(categorias).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
        </select>
        <select aria-label="Posición" value={v.posicion} onChange={(e) => ir({ posicion: e.target.value })} className={sel}>
          <option value="">Todas las posiciones</option>{posiciones.map((p) => <option key={p.codigo} value={p.codigo}>{p.codigo.replace("OL_", "OL ")} · {p.nombre}</option>)}
        </select>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-suave">
        <span>{cargando ? "Buscando…" : `${total} ${total === 1 ? "resultado" : "resultados"}`}
          {hay && <button type="button" onClick={() => ir({ nombre: "", liga: "", categoria: "", equipo: "", posicion: "" })} className="ml-3 font-semibold text-marca hover:underline">Quitar filtros</button>}</span>
        <label className="flex items-center gap-2 rounded-lg border border-borde bg-fondo px-3 py-1.5">
          <ArrowUpDown size={14} aria-hidden />
          <select aria-label="Ordenar" value={v.orden || "puntos"} onChange={(e) => ir({ orden: e.target.value })} className="bg-transparent font-semibold text-texto outline-none">
            <option value="puntos">Puntuación</option><option value="nombre">Nombre</option>
          </select>
        </label>
      </div>
    </div>
  );
}
