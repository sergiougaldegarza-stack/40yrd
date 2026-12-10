"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ArrowLeftRight } from "lucide-react";

type Op = { id: string; nombre: string; posicion: string };

/** Elige a los dos atletas del 1 vs 1 (cualquiera contra cualquiera, Checo 2026-12-10). */
export function Selector({ a, b, atletas }: { a: string; b: string; atletas: Op[] }) {
  const router = useRouter();
  const [cargando, startTransition] = useTransition();
  const ir = (na: string, nb: string) => startTransition(() => router.replace(`/1vs1?a=${na}&b=${nb}`, { scroll: false }));
  const opciones = atletas.map((x) => <option key={x.id} value={x.id}>{x.nombre} · {x.posicion.replace("OL_", "OL ")}</option>);
  return (
    <div className="tarjeta mb-4 grid items-center gap-3 p-4 md:grid-cols-[1fr_auto_1fr]">
      <select aria-label="Atleta 1" value={a} onChange={(e) => ir(e.target.value, b)} className="campo appearance-auto" style={{ borderColor: "#00c795" }}>{opciones}</select>
      <button type="button" onClick={() => ir(b, a)} className="btn btn-sec mx-auto" aria-label="Intercambiar lados" title="Intercambiar lados">
        <ArrowLeftRight size={16} aria-hidden />{cargando ? "…" : ""}
      </button>
      <select aria-label="Atleta 2" value={b} onChange={(e) => ir(a, e.target.value)} className="campo appearance-auto" style={{ borderColor: "#f5c542" }}>{opciones}</select>
    </div>
  );
}
