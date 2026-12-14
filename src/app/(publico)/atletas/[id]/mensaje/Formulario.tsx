"use client";
import { useActionState } from "react";
import Link from "next/link";
import { enviarMensaje } from "./acciones";
import { Aviso } from "@/components/ui";

export function FormMensaje({ atletaId }: { atletaId: string }) {
  const [estado, accion, pendiente] = useActionState(enviarMensaje, undefined);
  if (estado?.ok)
    return (
      <div className="tarjeta flex flex-col gap-3 p-6">
        <Aviso tipo="ok">{estado.ok}</Aviso>
        <Link href={`/atletas/${atletaId}`} className="btn btn-sec w-fit">Volver al perfil</Link>
      </div>
    );
  return (
    <form action={accion} className="tarjeta flex flex-col gap-4 p-5">
      <input type="hidden" name="atleta_id" value={atletaId} />
      <div>
        <label className="etq" htmlFor="texto">Tu mensaje</label>
        <textarea id="texto" name="texto" className="campo min-h-40" required minLength={10} maxLength={1500} placeholder="Preséntate y cuéntale por qué te interesa su perfil." />
      </div>
      <div>
        <label className="etq" htmlFor="contacto">Cómo pueden contactarte</label>
        <input id="contacto" name="contacto" className="campo" maxLength={200} placeholder="Celular, otro correo, WhatsApp, redes…" />
        <p className="mt-1 text-xs text-normal">El atleta no puede responderte por la plataforma. Te sugerimos dejar tu celular, otro correo o el medio que te parezca más conveniente para que te busque.</p>
      </div>
      <p className="text-xs text-suave">El mensaje llega al correo registrado en su Pre-registro; si es menor de edad, al de su padre, madre o tutor. Tú no verás ese correo.</p>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <button className="btn btn-marca" disabled={pendiente}>{pendiente ? "Enviando…" : "Enviar mensaje"}</button>
    </form>
  );
}
