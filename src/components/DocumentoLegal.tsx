import type { ReactNode } from "react";
import type { BloqueLegal } from "@/lib/documentoLegal";

/** Texto con **negritas**, correos y ligas a 40yrd.mx. */
function Linea({ texto }: { texto: string }) {
  const partes = texto.split(/(\*\*[^*]+\*\*|[\w.+-]+@40yrd\.mx|https:\/\/40yrd\.mx\S*)/g).filter(Boolean);
  return (
    <>
      {partes.map((p, i): ReactNode => {
        if (p.startsWith("**")) return <b key={i} className="text-texto">{p.slice(2, -2)}</b>;
        if (/@40yrd\.mx$/.test(p)) return <a key={i} href={`mailto:${p}`} className="text-marca underline">{p}</a>;
        if (p.startsWith("https://40yrd.mx")) return <a key={i} href={p.replace(/[.,;)]$/, "")} className="text-marca underline">{p}</a>;
        return p;
      })}
    </>
  );
}

/** Pinta el documento legal (o una parte) a partir de sus bloques. */
export function DocumentoLegal({ bloques, compacto = false }: { bloques: BloqueLegal[]; compacto?: boolean }) {
  const out: ReactNode[] = [];
  let lista: string[] = [];
  const cerrarLista = () => {
    if (lista.length) out.push(<ul key={`l${out.length}`} className="ml-5 list-disc space-y-1 text-suave">{lista.map((x, i) => <li key={i}><Linea texto={x} /></li>)}</ul>);
    lista = [];
  };
  bloques.forEach((b, i) => {
    if (b.t === "li") { lista.push(b.v); return; }
    cerrarLista();
    if (b.t === "h2") out.push(<h2 key={i} id={b.v.split(".")[0].toLowerCase().replace(/\s+/g, "-")} className={`titulo ${compacto ? "mt-3 text-base" : "mt-8 scroll-mt-20 text-xl"} text-marca`}>{b.v}</h2>);
    else if (b.t === "h3") out.push(<h3 key={i} className="mt-3 font-semibold text-texto">{b.v}</h3>);
    else if (b.t === "p") out.push(<p key={i} className="leading-relaxed text-suave"><Linea texto={b.v} /></p>);
    else if (b.t === "tabla") out.push(
      <div key={i} className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead><tr>{b.v[0].map((c, j) => <th key={j} className="border border-borde bg-white/5 px-2 py-1.5 font-semibold">{c}</th>)}</tr></thead>
          <tbody>{b.v.slice(1).map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} className="border border-borde px-2 py-1.5 align-top text-suave"><Linea texto={c} /></td>)}</tr>)}</tbody>
        </table>
      </div>,
    );
  });
  cerrarLista();
  return <div className={`flex flex-col ${compacto ? "gap-2 text-sm" : "gap-3"}`}>{out}</div>;
}
