import { notFound } from "next/navigation";
import { perfilPublico, porArea, recordsPersonales } from "@/lib/datos";
import { Avatar, Estrellas, NivelPill } from "@/components/ui";
import { Radar } from "@/components/Radar";
import { TarjetaColeccionable } from "@/components/TarjetaColeccionable";
import { estandar, estatura, fecha, fotoUrl, resultado } from "@/lib/formato";
import { AREA_DE, PRUEBAS_TIEMPO, type CodigoPrueba } from "@/lib/scoring";

const colorArea: Record<string, string> = { Velocidad: "var(--color-velocidad)", Agilidad: "var(--color-agilidad)", Fuerza: "var(--color-fuerza)", Potencia: "var(--color-potencia)" };

export default async function PerfilAtleta({ params }: PageProps<"/atletas/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const p = await perfilPublico(id);
  if (!p) notFound();
  const { atleta: a, evaluaciones, medidas, pruebas, lugar } = p;
  const ultima = evaluaciones[0];
  const anterior = evaluaciones[1];
  const pr = recordsPersonales(evaluaciones);
  const nombrePrueba = Object.fromEntries(pruebas.map((x) => [x.codigo, x.nombre]));
  const medidasLista = [
    { etiqueta: "Estatura", valor: estatura(medidas?.estatura_pulg) },
    { etiqueta: "Peso", valor: medidas ? `${Math.round(medidas.peso_lb)} lb` : "—" },
    { etiqueta: "Brazo", valor: medidas?.brazo_pulg ? `${medidas.brazo_pulg}"` : "—" },
    { etiqueta: "Mano", valor: medidas?.mano_pulg ? `${medidas.mano_pulg}"` : "—" },
    { etiqueta: "Wingspan", valor: medidas?.wingspan_pulg ? `${medidas.wingspan_pulg}"` : "—" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col items-center gap-2 text-center">
        <Avatar nombre={a.nombre_completo} foto={a.foto_path} pais={a.pais} tam={96} />
        <h1 className="titulo text-2xl">{a.nombre_completo}</h1>
        <p className="text-suave">
          <span className="chip mr-2">{[a.posicion_principal, a.posicion_secundaria].filter(Boolean).join(" / ").replaceAll("OL_", "OL ")}</span>
          Nac. {a.anio_nacimiento} · {[a.equipo, a.categoria, a.liga].filter(Boolean).join(" · ")}
        </p>
        {ultima && (
          <div className="mt-1 flex items-center gap-3">
            <span className="num titulo text-4xl text-marca">{Number(ultima.puntuacion).toFixed(1)}</span>
            <span className="text-left"><Estrellas n={ultima.estrellas} tam="text-xl" />{lugar && <span className="block text-xs text-suave">Lugar {lugar} general</span>}</span>
          </div>
        )}
      </section>

      {ultima && (
        <TarjetaColeccionable d={{
          nombre: a.nombre_completo, foto: fotoUrl(a.foto_path), posicion: a.posicion_principal, equipo: a.equipo, liga: a.liga,
          categoria: a.categoria, combine: ultima.combine, ciudad: ultima.ciudad, anio: new Date(ultima.fecha).getFullYear(),
          puntuacion: Number(ultima.puntuacion), estrellas: ultima.estrellas, lugar, medidas: medidasLista,
          pruebas: ultima.resultados.sort((x, y) => (pruebas.findIndex((q) => q.codigo === x.prueba_codigo) - pruebas.findIndex((q) => q.codigo === y.prueba_codigo))).map((r) => ({
            nombre: nombrePrueba[r.prueba_codigo], valor: r.nr ? "NR" : resultado(r.prueba_codigo, r.mejor, { carga: r.carga_mejor, reps: r.reps_mejor }),
            porcentaje: r.porcentaje, nivel: r.nivel,
          })),
        }} />
      )}

      <section className="tarjeta grid grid-cols-5 gap-2 p-4 text-center">
        {medidasLista.map((m) => <div key={m.etiqueta}><p className="text-xs text-suave">{m.etiqueta}</p><p className="num font-semibold">{m.valor}</p></div>)}
      </section>

      {ultima && (
        <section>
          <h2 className="titulo mb-3 text-lg">Resultados · {ultima.combine} <span className="text-sm font-normal normal-case text-suave">({fecha(ultima.fecha)})</span></h2>
          <div className="grid gap-3 md:grid-cols-2">
            {pruebas.map((pz) => {
              const r = ultima.resultados.find((x) => x.prueba_codigo === pz.codigo);
              if (!r) return null;
              const codigo = pz.codigo as CodigoPrueba;
              const prev = anterior?.resultados.find((x) => x.prueba_codigo === codigo);
              let tendencia: "↑" | "↓" | "=" | null = null;
              if (prev && !prev.nr && !r.nr && prev.mejor != null && r.mejor != null) {
                const mejoro = PRUEBAS_TIEMPO.includes(codigo) ? r.mejor < prev.mejor : r.mejor > prev.mejor;
                tendencia = r.mejor === prev.mejor ? "=" : mejoro ? "↑" : "↓";
              }
              const esPR = pr[codigo]?.evaluacion_id === ultima.id && evaluaciones.length > 1;
              return (
                <div key={codigo} className="tarjeta flex items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold">{pz.nombre}</p>
                    <p className="text-xs" style={{ color: colorArea[AREA_DE[codigo]] }}>{AREA_DE[codigo]}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {esPR && <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-pr" style={{ background: "rgb(167 139 250 / .12)" }}>Nuevo récord personal</span>}
                      {r.estandar_superado && <span className="rounded-full border border-excelente px-2 py-0.5 text-[11px] font-semibold text-excelente">Estándar superado</span>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="num titulo text-2xl">
                      {r.nr ? <span className="text-nr">NR</span> : resultado(codigo, r.mejor, { carga: r.carga_mejor, reps: r.reps_mejor })}
                      {tendencia && <span className={`ml-1 text-base ${tendencia === "↑" ? "text-excelente" : tendencia === "↓" ? "text-bajo" : "text-suave"}`} title="Contra el Combine anterior">{tendencia}</span>}
                    </p>
                    <p className="num text-xs text-suave">Estándar {estandar(codigo, r.estandar_valor)}</p>
                    <NivelPill nivel={r.nivel} porcentaje={r.porcentaje} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {ultima && (
        <section className="grid gap-4 md:grid-cols-2">
          <div className="tarjeta p-4">
            <h2 className="titulo mb-1 text-sm">Puntuación por área</h2>
            <p className="mb-2 text-xs text-suave">Informativa: no cambia la puntuación ni las estrellas.</p>
            <Radar valores={porArea(ultima.resultados)} />
          </div>
          <div className="tarjeta p-4">
            <h2 className="titulo mb-3 text-sm">Récords personales</h2>
            <ul className="flex flex-col gap-2 text-sm">
              {pruebas.map((pz) => {
                const v = pr[pz.codigo as CodigoPrueba];
                return <li key={pz.codigo} className="flex justify-between"><span>{pz.nombre}</span><span className="num text-suave">{v ? `${resultado(pz.codigo, v.valor, { carga: v.carga, reps: v.reps })} · ${fecha(v.fecha)}` : "—"}</span></li>;
              })}
            </ul>
          </div>
        </section>
      )}

      {evaluaciones.length > 1 && (
        <section className="tarjeta p-4">
          <h2 className="titulo mb-3 text-sm">Historial de Combines</h2>
          <ul className="flex flex-col gap-2 text-sm">
            {evaluaciones.map((e) => (
              <li key={e.id} className="flex items-center justify-between"><span>{e.combine} · {fecha(e.fecha)}</span><span className="num flex items-center gap-2">{Number(e.puntuacion).toFixed(1)} <Estrellas n={e.estrellas} tam="text-xs" /></span></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
