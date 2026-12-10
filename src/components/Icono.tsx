import {
  Activity, Award, ClipboardPen, Dumbbell, Flame, Gauge, KeyRound, LayoutDashboard, LogIn, Medal,
  ShieldCheck, Timer, Trophy, UserRound, Users, Zap, CalendarDays, Ruler, Star, Search, Swords, type LucideIcon,
} from "lucide-react";

/** Iconos de la plataforma (Módulo 10): trazo uniforme, sobre placa con degradado por sección. */
export const ICONOS = {
  top25: Trophy, pruebas: Timer, records: Medal, registro: ClipboardPen, entrar: LogIn, perfil: UserRound,
  dashboard: LayoutDashboard, atletas: Users, combines: CalendarDays, usuarios: KeyRound, seguridad: ShieldCheck,
  velocidad: Zap, agilidad: Activity, fuerza: Dumbbell, potencia: Flame, medidas: Ruler, puntuacion: Gauge,
  premio: Award, estrella: Star, buscar: Search, vs: Swords,
} satisfies Record<string, LucideIcon>;
export type NombreIcono = keyof typeof ICONOS;

/** Degradados por sección: marca, oro y los colores de área aprobados. */
const PLACAS: Partial<Record<NombreIcono, [string, string]>> = {
  top25: ["#f5c542", "#d97706"], vs: ["#f5c542", "#00c795"], records: ["#f5c542", "#b45309"], premio: ["#f5c542", "#b45309"],
  pruebas: ["#38bdf8", "#0369a1"], velocidad: ["#38bdf8", "#0369a1"],
  agilidad: ["#a78bfa", "#6d28d9"], fuerza: ["#fb923c", "#c2410c"], potencia: ["#f472b6", "#be185d"],
  usuarios: ["#f87171", "#b91c1c"], seguridad: ["#f87171", "#b91c1c"],
};
const MARCA: [string, string] = ["#00c795", "#047857"];

/** Icono suelto (menús, botones). */
export function Icono({ nombre, tam = 18, className = "" }: { nombre: NombreIcono; tam?: number; className?: string }) {
  const C = ICONOS[nombre];
  return <C size={tam} strokeWidth={2.2} className={className} aria-hidden />;
}

/** Icono en placa con degradado y brillo: encabezados, tarjetas y estados vacíos. */
export function PlacaIcono({ nombre, tam = 44 }: { nombre: NombreIcono; tam?: number }) {
  const [a, b] = PLACAS[nombre] ?? MARCA;
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl text-white shadow-lg"
      style={{ width: tam, height: tam, background: `linear-gradient(140deg, ${a}, ${b})`, boxShadow: `0 6px 18px -6px ${a}` }}
    >
      <span className="absolute inset-x-0 top-0 h-1/2 bg-white/15" aria-hidden />
      <Icono nombre={nombre} tam={Math.round(tam * 0.5)} className="relative drop-shadow" />
    </span>
  );
}
