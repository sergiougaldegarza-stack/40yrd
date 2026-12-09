/** Logo oficial 40 YRD (versión horizontal generada por Checo con Meta AI). */
export function Logo({ grande = false, className }: { grande?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/marca/logo-40yrd.png" alt="40 YRD · Combine Analytics México" className={className ?? (grande ? "h-20 w-auto" : "h-10 w-auto")} />
  );
}
