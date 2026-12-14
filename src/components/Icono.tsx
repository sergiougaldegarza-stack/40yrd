import {
  Activity, Award, ClipboardPen, Dumbbell, Flame, Gauge, KeyRound, LayoutDashboard, LogIn, Medal,
  ShieldCheck, Timer, Trophy, UserRound, Users, Zap, CalendarDays, Ruler, Star, Search, FootballHelmet, FileSpreadsheet, UserCheck,
} from "lucide-react";
import type { ComponentType, CSSProperties } from "react";

type PropsIcono = { size?: number; strokeWidth?: number; className?: string; style?: CSSProperties; "aria-hidden"?: boolean };

/** 1 vs 1: dos cascos frente a frente (Checo 2026-12-10). */
function Cascos({ size = 18, strokeWidth = 2.2, className = "" }: PropsIcono) {
  const t = Math.round(size * 0.72);
  return (
    <span className={`inline-flex items-center ${className}`} style={{ gap: Math.max(1, size * 0.04) }} aria-hidden>
      <FootballHelmet size={t} strokeWidth={strokeWidth} />
      <FootballHelmet size={t} strokeWidth={strokeWidth} style={{ transform: "scaleX(-1)" }} />
    </span>
  );
}

/** Iconos de la plataforma (Módulo 10): trazo uniforme, sobre placa con degradado por sección. */
export const ICONOS = {
  top25: Trophy, pruebas: Timer, records: Medal, registro: ClipboardPen, entrar: LogIn, perfil: UserRound,
  dashboard: LayoutDashboard, atletas: Users, combines: CalendarDays, usuarios: KeyRound, seguridad: ShieldCheck,
  velocidad: Zap, agilidad: Activity, fuerza: Dumbbell, potencia: Flame, medidas: Ruler, puntuacion: Gauge,
  premio: Award, estrella: Star, buscar: Search, vs: Cascos, coachData: FileSpreadsheet, coaches: UserCheck,
} satisfies Record<string, ComponentType<PropsIcono>>;
export type NombreIcono = keyof typeof ICONOS;

/** Degradados por sección: marca, oro y los colores de área aprobados. */
const PLACAS: Partial<Record<NombreIcono, [string, string]>> = {
  top25: ["#f5c542", "#d97706"], vs: ["#f5c542", "#00c795"], records: ["#f5c542", "#b45309"], premio: ["#f5c542", "#b45309"],
  pruebas: ["#38bdf8", "#0369a1"], velocidad: ["#38bdf8", "#0369a1"],
  agilidad: ["#a78bfa", "#6d28d9"], fuerza: ["#fb923c", "#c2410c"], potencia: ["#f472b6", "#be185d"],
  usuarios: ["#f87171", "#b91c1c"], seguridad: ["#f87171", "#b91c1c"],
  coachData: ["#34d399", "#047857"], coaches: ["#38bdf8", "#1e3a8a"],
};
const MARCA: [string, string] = ["#00c795", "#047857"];
/** Placas partidas en dos colores (1 vs 1: dorado contra turquesa). */
const PARTIDAS: Partial<Record<NombreIcono, true>> = { vs: true };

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
      style={{ width: tam, height: tam, background: PARTIDAS[nombre] ? `linear-gradient(135deg, ${a} 0 50%, ${b} 50% 100%)` : `linear-gradient(140deg, ${a}, ${b})`, boxShadow: `0 6px 18px -6px ${a}` }}
    >
      <span className="absolute inset-x-0 top-0 h-1/2 bg-white/15" aria-hidden />
      <Icono nombre={nombre} tam={Math.round(tam * 0.5)} className="relative drop-shadow" />
    </span>
  );
}
