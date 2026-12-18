import { DocumentoLegal } from "@/components/DocumentoLegal";
import { Encabezado } from "@/components/ui";
import { DOCUMENTO_LEGAL, FECHA_LEGAL } from "@/lib/documentoLegal";

export const metadata = { title: "Privacidad y Términos" };

const INDICE = [
  ["parte-i", "I. Aviso de Privacidad Integral"],
  ["parte-ii", "II. Aviso de Privacidad Simplificado"],
  ["parte-iii", "III. Consentimiento integral"],
  ["parte-iv", "IV. Términos y Condiciones"],
  ["parte-v", "V. Reglas para Coaches"],
];

/** Documento legal unificado v1.0, público en 40yrd.mx/privacidad (lo enlaza la casilla del Pre-registro). */
export default function Privacidad() {
  return (
    <>
      <Encabezado icono="registro" etiqueta="Documento legal" titulo="Privacidad y Términos" subtitulo={`Versión 1.0 · Última actualización: ${FECHA_LEGAL}`} />
      <nav className="tarjeta mb-6 flex flex-wrap gap-2 p-4 text-sm">
        {INDICE.map(([id, t]) => <a key={id} href={`#${id}`} className="rounded-full border border-borde px-3 py-1 text-suave hover:border-marca hover:text-marca">{t}</a>)}
      </nav>
      <article className="tarjeta p-5 md:p-8"><DocumentoLegal bloques={DOCUMENTO_LEGAL} /></article>
    </>
  );
}
