import Link from "next/link";
import { INDEXAR } from "@/lib/seo";
import { Encabezado } from "@/components/ui";
import { PlacaIcono, type NombreIcono } from "@/components/Icono";

export const metadata = { title: "Regístrate", robots: INDEXAR };

const OPCIONES: { href: string; icono: NombreIcono; titulo: string; texto: string; boton: string }[] = [
  { href: "/registro", icono: "registro", titulo: "Soy Atleta", texto: "Haz tu Pre-registro para participar en un Combine 40 YRD. Si eres menor, lo hace tu padre, madre o tutor.", boton: "Hacer mi Pre-registro" },
  { href: "/registro-coach", icono: "coaches", titulo: "Soy Coach", texto: "Solicita tu acceso para descargar los resultados de cada Combine y contactar atletas. Verificamos tu credencial.", boton: "Solicitar acceso" },
];

/** Elegir registro de Atleta o de Coach (Checo 2026-12-14). */
export default function Registrarme() {
  return (
    <div className="mx-auto max-w-3xl">
      <Encabezado icono="registro" etiqueta="Únete a 40 YRD" titulo="Regístrate" subtitulo="Elige cómo quieres entrar a la plataforma." />
      <div className="grid gap-4 md:grid-cols-2">
        {OPCIONES.map((o) => (
          <Link key={o.href} href={o.href} className="tarjeta group flex flex-col gap-4 p-6 transition hover:border-marca">
            <PlacaIcono nombre={o.icono} tam={64} />
            <h2 className="titulo text-2xl italic" style={{ fontWeight: 800 }}>{o.titulo.toUpperCase()}</h2>
            <p className="flex-1 text-sm text-suave">{o.texto}</p>
            <span className="btn btn-marca w-full">{o.boton}</span>
          </Link>
        ))}
      </div>
      <p className="mt-6 text-center text-sm text-suave">¿Ya tienes cuenta? <Link href="/entrar" className="text-marca hover:underline">Inicia sesión</Link></p>
    </div>
  );
}
