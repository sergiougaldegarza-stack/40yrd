import { INDEXAR } from "@/lib/seo";
import { Encabezado } from "@/components/ui";
import { FootballIQ } from "./FootballIQ";

export const metadata = {
  title: "Football IQ",
  description: "Aprende a leer el juego por posición, de Infantil a PRO: formaciones, rutas, carreras, coberturas y playbook.",
  robots: INDEXAR,
};

export default function PaginaFootballIQ() {
  return (
    <>
      <Encabezado icono="iq" etiqueta="40 YRD" titulo="Football IQ" subtitulo="Aprende a leer el juego de tu posición, de Infantil a PRO." />
      <FootballIQ />
    </>
  );
}
