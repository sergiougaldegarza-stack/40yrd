/** Logo oficial 40 YRD (versión horizontal generada por Checo con Meta AI).
 *  En menú y portadas: marca + línea + leyenda «Combine Analytics · México» debajo (Checo 2026-12-09).
 *  Sin tamaño (tarjeta coleccionable): imagen original completa. */
export function Logo({ grande = false, tam }: { grande?: boolean; tam?: "menu" | "movil" }) {
  if (!grande && !tam) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/marca/logo-40yrd-completo.png" alt="40 YRD · Combine Analytics México" className="h-10 w-auto" />;
  }
  const v = grande ? { img: "h-20", txt: "text-xs tracking-[0.25em]" } : tam === "menu" ? { img: "h-14", txt: "text-[10px] tracking-[0.2em]" } : { img: "h-9", txt: "text-[7px] tracking-[0.18em]" };
  return (
    <span className="inline-flex flex-col items-stretch">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca/logo-40yrd-marca.png" alt="40 YRD" className={`${v.img} w-auto`} />
      <span className="mt-1.5 h-px bg-gradient-to-r from-marca via-white/50 to-transparent" />
      <span className={`mt-1 whitespace-nowrap font-semibold uppercase text-white/85 ${v.txt}`}>Combine Analytics · México</span>
    </span>
  );
}
