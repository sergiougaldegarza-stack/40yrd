import { notFound } from "next/navigation";
import Link from "next/link";
import { requiereRol } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { filaDesdeEvaluacion } from "@/lib/evaluaciones";
import { Aviso, Encabezado, Estrellas, NivelPill } from "@/components/ui";
import { estandar, resultado } from "@/lib/formato";
import { FormCorreccion } from "./FormCorreccion";

export default async function Evaluacion({ params }: PageProps<"/admin/evaluaciones/[id]">) {
  await requiereRol("admin_general", "admin_combine");
  const { id } = await params;
  const sb = supabaseAdmin();
  const { data: ev } = await sb.from("evaluaciones").select("*, atletas(nombre_completo), combines(nombre, id), resultados(*)").eq("id", id).maybeSingle();
  if (!ev) notFound();
  const actual = await filaDesdeEvaluacion(sb, id);
  const { data: pruebas } = await sb.from("pruebas").select("codigo, nombre, que_mide, como_se_ejecuta").order("orden");
  const { data: posiciones } = await sb.from("posiciones").select("codigo").order("orden");
  const a = ev.atletas as { nombre_completo: string };
  const c = ev.combines as { nombre: string; id: string };
  type R = { prueba_codigo: string; nr: boolean; mejor: number | null; carga_mejor: number | null; reps_mejor: number | null; estandar_valor: number | null; porcentaje: number | null; nivel: "Excelente" | "Normal" | "Bajo" | "NR" | null; faltante: boolean; division: string | null; carga_ref: number | null };
  const res = (ev.resultados ?? []) as R[];
  return (
    <>
      <Encabezado icono="puntuacion" etiqueta="Evaluación" titulo={a.nombre_completo} subtitulo={`${c.nombre} · ${ev.posicion} · ${ev.estado === "borrador" ? "Borrador" : ev.estado === "enviada" ? "Enviada a publicación" : "Publicada"}`}>
        <Link href={`/admin/combines/${c.id}`} className="btn btn-sec">Volver</Link>
      </Encabezado>
      {(ev.alertas ?? []).length > 0 && <div className="mb-4"><Aviso tipo={ev.estado_captura === "REVISAR" ? "error" : "info"}><b>{ev.estado_captura}:</b> {(ev.alertas as string[]).join("; ")}</Aviso></div>}
      {ev.motivo_sd && <div className="mb-4"><Aviso>Pruebas sin dato (SD) · motivo: <b>{ev.motivo_sd}</b> (solo administradores; en público se ve &quot;SD&quot;).</Aviso></div>}
      <section className="tarjeta mb-6 p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="titulo text-sm">Resultado calculado</h2>
          {ev.completa ? <span className="num titulo text-xl text-marca">{Number(ev.puntuacion).toFixed(2)} <Estrellas n={ev.estrellas} /></span> : <span className="text-sm text-bajo">Incompleta: no entra al ranking</span>}</div>
        <div className="grid gap-2 md:grid-cols-2">
          {(pruebas ?? []).map((p) => {
            const r = res.find((x) => x.prueba_codigo === p.codigo);
            return (
              <div key={p.codigo} className="flex items-center justify-between rounded-lg bg-fondo px-3 py-2 text-sm">
                <span>{p.nombre}{p.codigo === "BENCH_PRESS" && r?.division && <span className="block text-xs text-suave">División {r.division} · referencia {r.carga_ref} lb</span>}</span>
                <span className="text-right">
                  <span className="num block font-semibold">{!r || r.faltante ? <span className="text-bajo">Falta</span> : r.nr ? <span title="Sin dato">SD</span> : resultado(p.codigo, r.mejor, { carga: r.carga_mejor, reps: r.reps_mejor })}</span>
                  <span className="num block text-xs text-suave">Estándar {estandar(p.codigo, r?.estandar_valor)}</span>
                  <NivelPill nivel={r?.nivel ?? null} porcentaje={r?.porcentaje} />
                </span>
              </div>
            );
          })}
        </div>
      </section>
      {ev.estado === "borrador" && actual ? (
        <FormCorreccion id={id} fila={actual.fila} confirmados={actual.confirmados} evaluador={ev.evaluador ?? ""} posiciones={(posiciones ?? []).map((p) => p.codigo)}
          alertasConfirmar={(ev.alertas as string[]).filter((x) => x.startsWith("Confirmar"))} />
      ) : (
        <Aviso>Esta evaluación ya no se puede editar{ev.estado === "publicada" ? ": está publicada." : ": fue enviada a publicación."}</Aviso>
      )}
    </>
  );
}
