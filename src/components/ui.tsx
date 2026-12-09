import { bandera, fotoUrl, iniciales } from "@/lib/formato";
import type { Nivel } from "@/lib/scoring";

export function Estrellas({ n, tam = "text-base" }: { n: number | null | undefined; tam?: string }) {
  const k = n ?? 0;
  return (
    <span className={`${tam} tracking-tight`} aria-label={`${k} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= k ? "text-estrella" : "text-suave/40"}>★</span>
      ))}
    </span>
  );
}

const colorNivel: Record<Nivel, string> = {
  Excelente: "var(--color-excelente)",
  Normal: "var(--color-normal)",
  Bajo: "var(--color-bajo)",
  NR: "var(--color-nr)",
};
export function NivelPill({ nivel, porcentaje }: { nivel: Nivel | null; porcentaje?: number | null }) {
  if (!nivel) return null;
  const c = colorNivel[nivel];
  return (
    <span
      className="num inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
      style={{ color: c, background: `color-mix(in srgb, ${c} 12%, transparent)` }}
    >
      {nivel}
      {nivel !== "NR" && porcentaje != null && <span>· {Number(porcentaje).toFixed(0)}%</span>}
    </span>
  );
}

export function Avatar({ nombre, foto, pais, tam = 44 }: { nombre: string; foto?: string | null; pais?: string | null; tam?: number }) {
  const url = fotoUrl(foto);
  return (
    <span className="relative inline-block shrink-0" style={{ width: tam, height: tam }}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full rounded-full object-cover" />
      ) : (
        <span className="titulo flex h-full w-full items-center justify-center rounded-full bg-borde text-marca" style={{ fontSize: tam / 2.8 }}>
          {iniciales(nombre)}
        </span>
      )}
      {pais && (
        <span className="absolute -bottom-0.5 -right-0.5 leading-none" style={{ fontSize: Math.max(12, tam / 3.5) }}>
          {bandera(pais)}
        </span>
      )}
    </span>
  );
}

export function Medalla({ lugar }: { lugar: number }) {
  if (lugar === 1) return <span title="Oro" className="text-2xl">🥇</span>;
  if (lugar === 2) return <span title="Plata" className="text-2xl">🥈</span>;
  if (lugar === 3) return <span title="Bronce" className="text-2xl">🥉</span>;
  return <span className="num w-8 text-center font-semibold text-suave">{lugar}</span>;
}

export function Encabezado({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="titulo text-2xl md:text-3xl">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-suave">{subtitulo}</p>}
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </div>
  );
}

export function Vacio({ icono = "🏈", titulo, texto, children }: { icono?: string; titulo: string; texto?: string; children?: React.ReactNode }) {
  return (
    <div className="tarjeta flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-borde text-2xl">{icono}</span>
      <h2 className="titulo text-lg">{titulo}</h2>
      {texto && <p className="max-w-md text-suave">{texto}</p>}
      {children}
    </div>
  );
}

export function Aviso({ tipo = "info", children }: { tipo?: "info" | "error" | "ok"; children: React.ReactNode }) {
  const c = tipo === "error" ? "border-bajo text-bajo" : tipo === "ok" ? "border-excelente text-excelente" : "border-borde text-suave";
  return <div className={`rounded-lg border px-4 py-3 text-sm ${c}`}>{children}</div>;
}
