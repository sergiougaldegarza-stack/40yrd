export function Logo({ grande = false }: { grande?: boolean }) {
  return (
    <span className={`titulo inline-flex items-baseline ${grande ? "text-4xl" : "text-xl"}`} aria-label="40 YRD">
      <span className="text-marca">40</span>
      <span className="ml-1 text-texto">YRD</span>
    </span>
  );
}
