/** Marca 40 YRD: "40" en placa inclinada color marca, como gráfico de transmisión. */
export function Logo({ grande = false }: { grande?: boolean }) {
  return (
    <span className={`titulo inline-flex items-center italic ${grande ? "text-4xl" : "text-xl"}`} aria-label="40 YRD" style={{ fontWeight: 800 }}>
      <span className="-skew-x-12 rounded-[4px] bg-marca px-1.5 leading-tight text-fondo shadow-[0_0_18px_-4px_var(--color-marca)]">
        <span className="inline-block skew-x-12">40</span>
      </span>
      <span className="ml-1.5 tracking-wider text-texto">YRD</span>
    </span>
  );
}
