import Link from "next/link";
import Image from "next/image";
import { accesoField } from "@/lib/fieldRecord";
import { ESTACIONES } from "@/lib/fieldEstaciones";
import { FormCodigo } from "./FormCodigo";

export const metadata = { title: "Field Record" };

/** Pantalla de las tabletas: código del día y elección de estación. Sin menú de la app. */
export default async function Field() {
  const acceso = await accesoField();
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-fondo p-6">
      <div className="mb-6 flex items-center gap-4 border-b-2 border-marca pb-3">
        <Image src="/marca/logo-40yrd-marca.png" alt="40 YRD" width={120} height={32} className="h-8 w-auto" />
        <span className="titulo text-2xl italic">FIELD RECORD</span>
        {acceso && <span className="ml-auto text-sm text-suave">{acceso.nombre}</span>}
      </div>
      {!acceso ? <FormCodigo /> : (
        <>
          <p className="mb-4 text-lg text-suave">Elige tu estación</p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {ESTACIONES.map((e) => (
              <Link key={e.codigo} href={`/field/${e.codigo}`} className="tarjeta flex h-32 items-center justify-center text-center text-2xl font-black italic hover:border-marca">{e.nombre.toUpperCase()}</Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
