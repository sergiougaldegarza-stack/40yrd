import { PlacaIcono, type NombreIcono } from "./Icono";
import { fotoUrl, iniciales } from "@/lib/formato";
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
        // Bandera en SVG (Windows no dibuja los emojis de bandera y mostraba "MX").
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/banderas/${pais.toLowerCase()}.svg`} alt={pais.toUpperCase()} title={pais.toUpperCase()}
          className="absolute -bottom-0.5 -right-0.5 rounded-[2px] shadow ring-1 ring-black/40"
          style={{ width: Math.max(16, tam / 3), height: Math.max(16, tam / 3) * 2 / 3 }} />
      )}
    </span>
  );
}

/** Número de lugar: placa inclinada; oro, plata y bronce para el podio. */
export function Medalla({ lugar, tam = "md" }: { lugar: number; tam?: "md" | "lg" }) {
  const podio = lugar === 1 ? "var(--color-oro)" : lugar === 2 ? "var(--color-plata)" : lugar === 3 ? "var(--color-bronce)" : null;
  const caja = tam === "lg" ? "h-12 w-12 text-2xl" : "h-10 w-10 text-lg";
  return (
    <span
      title={podio ? ["Oro", "Plata", "Bronce"][lugar - 1] : `Lugar ${lugar}`}
      className={`num titulo inline-flex -skew-x-12 items-center justify-center rounded-md italic ${caja}`}
      style={podio
        ? { background: `linear-gradient(150deg, ${podio}, color-mix(in srgb, ${podio} 55%, #000))`, color: "#0f172a", fontWeight: 800, boxShadow: `0 4px 14px -4px ${podio}` }
        : { background: "var(--color-fondo)", border: "1px solid var(--color-borde)", color: "var(--color-suave)", fontWeight: 800 }}
    >
      <span className="skew-x-12">{lugar}</span>
    </span>
  );
}

/** Encabezado de sección tipo gráfico de transmisión: franja, título inclinado y placa de icono. */
export function Encabezado({ titulo, subtitulo, icono, etiqueta, children }: { titulo: string; subtitulo?: string; icono?: NombreIcono; etiqueta?: string; children?: React.ReactNode }) {
  return (
    <div className="portada relative mb-6 overflow-hidden rounded-2xl border border-borde px-5 py-6 md:px-8 md:py-8">
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {icono && <PlacaIcono nombre={icono} tam={52} />}
          <div className="min-w-0">
            {etiqueta && <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.2em] text-marca">{etiqueta}</p>}
            <h1 className="titulo text-3xl italic leading-none md:text-5xl" style={{ fontWeight: 800 }}>{titulo}</h1>
            {subtitulo && <p className="mt-2 max-w-2xl text-sm text-suave md:text-base">{subtitulo}</p>}
          </div>
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  );
}

/** Título de bloque dentro de una página. */
export function Seccion({ titulo, icono, children }: { titulo: string; icono?: NombreIcono; children?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3 border-b border-borde pb-2">
      <h2 className="titulo flex items-center gap-2 text-sm italic" style={{ fontWeight: 800 }}>
        {icono && <PlacaIcono nombre={icono} tam={26} />}{titulo}
      </h2>
      {children}
    </div>
  );
}

export function Vacio({ icono = "top25", titulo, texto, children }: { icono?: NombreIcono; titulo: string; texto?: string; children?: React.ReactNode }) {
  return (
    <div className="tarjeta flex flex-col items-center gap-3 px-6 py-14 text-center">
      <PlacaIcono nombre={icono} tam={60} />
      <h2 className="titulo mt-2 text-lg italic" style={{ fontWeight: 800 }}>{titulo}</h2>
      {texto && <p className="max-w-md text-suave">{texto}</p>}
      {children}
    </div>
  );
}

export function Aviso({ tipo = "info", children }: { tipo?: "info" | "error" | "ok"; children: React.ReactNode }) {
  const c = tipo === "error" ? "border-bajo text-bajo" : tipo === "ok" ? "border-excelente text-excelente" : "border-borde text-suave";
  return <div className={`rounded-lg border px-4 py-3 text-sm ${c}`}>{children}</div>;
}
