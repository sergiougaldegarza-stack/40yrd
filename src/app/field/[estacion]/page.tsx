import { notFound, redirect } from "next/navigation";
import { accesoField, listaEstacion } from "@/lib/fieldRecord";
import { estacion as buscar } from "@/lib/fieldEstaciones";
import { Captura } from "./Captura";

export const metadata = { title: "Field Record" };

export default async function EstacionField({ params }: { params: Promise<{ estacion: string }> }) {
  const { estacion } = await params;
  const e = buscar(estacion);
  if (!e) notFound();
  const acceso = await accesoField();
  if (!acceso) redirect("/field");
  const lista = await listaEstacion(acceso.combineId, e.codigo);
  return <Captura combineId={acceso.combineId} estacion={e.codigo} lista={lista} />;
}
