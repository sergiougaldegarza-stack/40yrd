import { notFound } from "next/navigation";
import { requiereRol } from "@/lib/auth";
import { supabasePublico } from "@/lib/supabase/server";
import { Encabezado } from "@/components/ui";
import { FormMensaje } from "./Formulario";

export const metadata = { title: "Escribir al atleta" };

/** Mensaje de Coach a atleta (M9): solo coaches aprobados y el Admin General. */
export default async function Mensaje({ params }: { params: Promise<{ id: string }> }) {
  await requiereRol("coach", "admin_general");
  const { id } = await params;
  const { data: a } = await supabasePublico().from("v_atletas_publicos").select("id, nombre_completo, posicion_principal, equipo").eq("id", id).maybeSingle();
  if (!a) notFound();
  return (
    <div className="mx-auto max-w-2xl">
      <Encabezado icono="coaches" etiqueta="Mensaje de Coach" titulo="Escribir al atleta" subtitulo={`${a.nombre_completo} · ${a.posicion_principal}${a.equipo ? ` · ${a.equipo}` : ""}`} />
      <FormMensaje atletaId={a.id} />
    </div>
  );
}
