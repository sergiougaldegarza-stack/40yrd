import { DocumentoLegal } from "@/components/DocumentoLegal";
import { INDEXAR } from "@/lib/seo";
import { Encabezado } from "@/components/ui";
import { DOCUMENTO_LEGAL, FECHA_LEGAL } from "@/lib/documentoLegal";

export const metadata = { title: "Privacidad y Términos", robots: INDEXAR };

/** Documento legal unificado v1.0, público en 40yrd.mx/privacidad (lo enlaza la casilla del Pre-registro). */
export default function Privacidad() {
  return (
    <>
      <Encabezado icono="registro" etiqueta="Privacidad, Consentimiento y Términos" titulo="Documento legal 40 YRD" subtitulo={`Versión 1.0 · Última actualización: ${FECHA_LEGAL}`} />
      <article className="tarjeta p-5 md:p-8"><DocumentoLegal bloques={DOCUMENTO_LEGAL} /></article>
    </>
  );
}
