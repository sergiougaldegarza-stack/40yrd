import {
  Activity, Award, ClipboardPen, Dumbbell, Flame, Gauge, KeyRound, LayoutDashboard, LogIn, Medal,
  ShieldCheck, Timer, Trophy, UserRound, Users, Zap, CalendarDays, Ruler, Star, Search, FootballHelmet, FileSpreadsheet,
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

/** Coach: pizarra de jugadas con X, O y ruta (Checo 2026-12-14), navy sobre placa blanca. */
function Pizarra({ size = 18, className = "", style }: PropsIcono) {
  const t = "#f1f5f9"; // trazos de la jugada, del color de la placa
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} style={style} aria-hidden>
      <rect x="4.5" y="4" width="15" height="18" rx="2" fill="currentColor" />
      <rect x="8.5" y="2.4" width="7" height="3.6" rx="1.2" fill="currentColor" stroke={t} strokeWidth="1" />
      <path d="M7.6 9.2l2.4 2.4M10 9.2l-2.4 2.4" stroke={t} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="15.6" cy="16.6" r="1.6" fill="none" stroke={t} strokeWidth="1.5" />
      <path d="M9.6 12.8c1.6 2.4 3.4 3.2 4.4 3.4" fill="none" stroke={t} strokeWidth="1.3" strokeLinecap="round" strokeDasharray="1.6 1.4" />
      <path d="M12.6 15.4l1.6.9-.6 1.6" fill="none" stroke={t} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Football IQ: escudo con las 4 barras de nivel (Checo 2026-12-29). */
function EscudoIQ({ size = 18, strokeWidth = 2.2, className = "", style }: PropsIcono) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} style={style} aria-hidden>
      <path d="M12 2.5 4.5 5.2v6.1c0 4.7 3.2 8.4 7.5 10.2 4.3-1.8 7.5-5.5 7.5-10.2V5.2z" />
      <path d="M8.6 16v-1.6M10.9 16v-3.6M13.1 16v-5.6M15.4 16V8.4" />
    </svg>
  );
}

/** Iconos de la plataforma (Módulo 10): trazo uniforme, sobre placa con degradado por sección. */
export const ICONOS = {
  top25: Trophy, pruebas: Timer, records: Medal, registro: ClipboardPen, entrar: LogIn, perfil: UserRound,
  dashboard: LayoutDashboard, atletas: Users, combines: CalendarDays, usuarios: KeyRound, seguridad: ShieldCheck,
  velocidad: Zap, agilidad: Activity, fuerza: Dumbbell, potencia: Flame, medidas: Ruler, puntuacion: Gauge,
  premio: Award, estrella: Star, buscar: Search, vs: Cascos, coachData: FileSpreadsheet, coaches: Pizarra, iq: EscudoIQ,
} satisfies Record<string, ComponentType<PropsIcono>>;
export type NombreIcono = keyof typeof ICONOS;

/** Degradados por sección: marca, oro y los colores de área aprobados. */
const PLACAS: Partial<Record<NombreIcono, [string, string]>> = {
  top25: ["#f5c542", "#d97706"], vs: ["#f5c542", "#00c795"], records: ["#f5c542", "#b45309"], premio: ["#f5c542", "#b45309"],
  pruebas: ["#38bdf8", "#0369a1"], velocidad: ["#38bdf8", "#0369a1"],
  agilidad: ["#a78bfa", "#6d28d9"], fuerza: ["#fb923c", "#c2410c"], potencia: ["#f472b6", "#be185d"],
  usuarios: ["#f87171", "#b91c1c"], seguridad: ["#f87171", "#b91c1c"],
  coachData: ["#34d399", "#047857"], iq: ["#00ffc8", "#14b4ff"], coaches: ["#ffffff", "#e2e8f0"],
};
const MARCA: [string, string] = ["#00c795", "#047857"];
/** Placas partidas en dos colores (1 vs 1: dorado contra turquesa). */
const PARTIDAS: Partial<Record<NombreIcono, true>> = { vs: true };
/** Placas claras: dibujo navy sobre blanco (Coach, Checo 2026-12-14). */
const CLARAS: Partial<Record<NombreIcono, true>> = { coaches: true };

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
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-lg ${CLARAS[nombre] ? "text-[#0f172a]" : "text-white"}`}
      style={{ width: tam, height: tam, background: PARTIDAS[nombre] ? `linear-gradient(135deg, ${a} 0 50%, ${b} 50% 100%)` : `linear-gradient(140deg, ${a}, ${b})`, boxShadow: CLARAS[nombre] ? "0 6px 18px -6px rgba(255,255,255,.45)" : `0 6px 18px -6px ${a}` }}
    >
      <span className="absolute inset-x-0 top-0 h-1/2 bg-white/15" aria-hidden />
      <Icono nombre={nombre} tam={Math.round(tam * (CLARAS[nombre] ? 0.6 : 0.5))} className={`relative ${CLARAS[nombre] ? "" : "drop-shadow"}`} />
    </span>
  );
}
