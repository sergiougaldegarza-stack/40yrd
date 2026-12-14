import { Logo } from "@/components/Logo";
import Link from "next/link";
import { PlacaIcono } from "@/components/Icono";
import { FormularioEntrar } from "./Formulario";

export const metadata = { title: "Iniciar sesión" };

export default function Entrar() {
  return (
    <div className="mx-auto max-w-sm">
      <div className="mb-6 text-center"><Logo grande /></div>
      <h1 className="titulo mb-4 text-center text-xl">Iniciar sesión</h1>
      <FormularioEntrar />
      {/* Acceso de Coaches fuera de la caja, más visible (Checo 2026-12-14) */}
      <Link href="/registro-coach" className="tarjeta mt-4 flex items-center gap-4 p-4 transition hover:border-marca">
        <PlacaIcono nombre="coaches" tam={52} />
        <span>
          <span className="titulo block text-lg italic" style={{ fontWeight: 800 }}>¿ERES COACH?</span>
          <span className="text-sm text-suave">Solicita tu acceso a <span className="font-semibold text-marca">Coach Data</span></span>
        </span>
      </Link>
    </div>
  );
}
