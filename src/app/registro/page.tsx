import { supabasePublico } from "@/lib/supabase/server";
import { INDEXAR } from "@/lib/seo";
import { Encabezado } from "@/components/ui";
import { FormularioRegistro } from "./Formulario";

export const metadata = { title: "Pre-registro", robots: INDEXAR };

export default async function Registro() {
  const sb = supabasePublico();
  const [ligas, categorias, equipos, posiciones] = await Promise.all([
    sb.from("ligas").select("id, nombre").eq("aprobada", true).order("nombre"),
    sb.from("categorias").select("id, liga_id, nombre").order("orden"),
    sb.from("equipos").select("id, liga_id, nombre").eq("aprobado", true).order("nombre"),
    sb.from("posiciones").select("codigo, nombre").order("orden"),
  ]);
  return (
    <div className="mx-auto max-w-2xl">
      <Encabezado icono="registro" etiqueta="Únete al Combine" titulo="Pre-registro" subtitulo="Regístrate para participar en un Combine 40 YRD. Tus medidas y pruebas se toman el día del Combine." />
      <FormularioRegistro ligas={ligas.data ?? []} categorias={categorias.data ?? []} equipos={equipos.data ?? []} posiciones={posiciones.data ?? []} />
    </div>
  );
}
