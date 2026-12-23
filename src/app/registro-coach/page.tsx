import { Encabezado } from "@/components/ui";
import { INDEXAR } from "@/lib/seo";
import { FormularioCoach } from "./Formulario";

export const metadata = { title: "Registro de Coach", robots: INDEXAR };

export default function RegistroCoach() {
  return (
    <div className="mx-auto max-w-2xl">
      <Encabezado icono="coaches" etiqueta="Acceso para Coaches" titulo="Soy Coach"
        subtitulo="Solicita tu acceso para descargar los resultados de cada Combine. Verificamos tu credencial antes de activarte." />
      <FormularioCoach />
    </div>
  );
}
