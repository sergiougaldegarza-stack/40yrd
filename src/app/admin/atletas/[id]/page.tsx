import { notFound } from "next/navigation";
import Link from "next/link";
import { requiereRol } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { enLinea, tieneConsentimiento } from "@/lib/consentimiento";
import { Avatar, Encabezado, Estrellas } from "@/components/ui";
import { estatura, fecha } from "@/lib/formato";
import { cambiarActivo } from "../../acciones";
import { FormConsentimiento } from "./FormConsentimiento";
import { FormHighlightsAdmin } from "./FormHighlightsAdmin";

export default async function DetalleAtleta({ params }: PageProps<"/admin/atletas/[id]">) {
  const u = await requiereRol("admin_general", "admin_combine");
  const { id } = await params;
  const sb = supabaseAdmin();
  const { data: a } = await sb.from("atletas").select("*, ligas(nombre), categorias(nombre), equipos(nombre, aprobado)").eq("id", id).maybeSingle();
  if (!a) notFound();
  const [{ data: fichas }, { data: evs }, { data: cons }] = await Promise.all([
    sb.from("fichas_combine").select("*, combines(nombre)").eq("atleta_id", id).order("creado_en", { ascending: false }),
    sb.from("evaluaciones").select("id, estado, puntuacion, estrellas, completa, combines(nombre, fecha)").eq("atleta_id", id),
    sb.from("consentimientos").select("tipo, version, otorgado_por, relacion, otorgado_en, revocado_en").eq("atleta_id", id),
  ]);
  let urlHoja: string | null = null;
  if (a.consentimiento_path) urlHoja = (await sb.storage.from("consentimientos").createSignedUrl(a.consentimiento_path, 300)).data?.signedUrl ?? null;
  const dato = (t: string, v: React.ReactNode) => <div><dt className="text-xs text-suave">{t}</dt><dd>{v || "—"}</dd></div>;
  // CURP/pasaporte y fecha completa: solo el Admin General (Checo 2026-12-09)
  const general = u.rol === "admin_general";
  const nom = (x: unknown) => (x as { nombre: string } | null)?.nombre;
  return (
    <>
      <Encabezado icono="perfil" etiqueta="Atleta" titulo={a.nombre_completo} subtitulo={a.activo ? "Cuenta activa" : "Cuenta desactivada"}>
        {(evs ?? []).some((e) => e.estado === "publicada") && tieneConsentimiento({ consentimiento_path: a.consentimiento_path, consentimientos: cons }) && <Link href={`/atletas/${id}`} className="btn btn-sec">Ver perfil público</Link>}
      </Encabezado>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="tarjeta p-5">
          <div className="mb-4 flex items-center gap-3"><Avatar nombre={a.nombre_completo} foto={a.foto_path} pais={a.pais} tam={56} /><span className="chip">{[a.posicion_principal, a.posicion_secundaria].filter(Boolean).join(" / ")}</span></div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {dato("Documento", general ? `${a.tipo_documento} ${a.numero_documento}` : (a.tipo_documento === "PASAPORTE" ? "Pasaporte" : "CURP"))}{dato("Nacimiento", general ? fecha(a.fecha_nacimiento) : String(a.fecha_nacimiento).slice(0, 4))}
            {dato("Liga", nom(a.ligas))}{dato("Categoría", nom(a.categorias))}
            {dato("Equipo", <>{nom(a.equipos)}{a.equipos && !(a.equipos as { aprobado: boolean }).aprobado && <span className="ml-1 text-xs text-normal">(por aprobar)</span>}</>)}{dato("País y ciudad", [a.pais, a.ciudad].filter(Boolean).join(" · "))}
            {dato("Correo", `${a.correo} (${a.tipo_correo})`)}{dato("Tutor", a.tutor_nombre ? `${a.tutor_nombre} (${a.tutor_relacion})` : null)}
          </dl>
        </section>
        <section className="tarjeta p-5">
          <h2 className="titulo mb-2 text-sm">Consentimiento</h2>
          <p className={`mb-3 text-sm ${enLinea({ consentimientos: cons }) ? "text-excelente" : "text-normal"}`}>{enLinea({ consentimientos: cons }) ? "Aceptado en línea en el Pre-registro." : "No hay consentimiento en línea. Sin consentimiento el perfil no se publica."}</p>
          <h3 className="titulo mb-2 text-xs text-suave">Hoja física firmada (opcional, respaldo)</h3>
          {a.consentimiento_path ? (
            <p className="mb-3 text-sm text-excelente">Cargada el {fecha(a.consentimiento_cargado_en)}. {urlHoja && <a className="underline" href={urlHoja} target="_blank">Ver archivo</a>}</p>
          ) : <p className="mb-3 text-sm text-suave">Sin hoja física cargada.</p>}
          <FormConsentimiento atletaId={id} />
          <h3 className="titulo mb-2 mt-5 text-xs text-suave">Consentimientos del Pre-registro</h3>
          <ul className="text-xs text-suave">{(cons ?? []).map((c) => <li key={c.tipo}>{c.tipo.replaceAll("_", " ")} · {c.otorgado_por} ({c.relacion}) · {fecha(c.otorgado_en)}</li>)}</ul>
        </section>
        <section className="tarjeta p-5">
          <h2 className="titulo mb-2 text-sm">Fichas Combine</h2>
          {(fichas ?? []).length === 0 ? <p className="text-sm text-suave">Sin Ficha Combine todavía.</p> : (fichas ?? []).map((f) => (
            <p key={f.id} className="num border-t border-borde py-2 text-sm first:border-0">{nom(f.combines) ?? "Previa"} · {estatura(f.estatura_pulg)} · {Number(f.peso_lb)} lb · brazo {f.brazo_pulg ?? "—"} · mano {f.mano_pulg ?? "—"} · wingspan {f.wingspan_pulg ?? "—"}</p>
          ))}
        </section>
        <section className="tarjeta p-5">
          <h2 className="titulo mb-2 text-sm">Evaluaciones</h2>
          {(evs ?? []).length === 0 ? <p className="text-sm text-suave">Sin evaluaciones.</p> : (evs ?? []).map((e) => (
            <Link key={e.id} href={`/admin/evaluaciones/${e.id}`} className="flex justify-between border-t border-borde py-2 text-sm first:border-0 hover:text-marca">
              <span>{nom(e.combines)} · {e.estado}</span><span className="num">{e.completa ? <>{Number(e.puntuacion).toFixed(1)} <Estrellas n={e.estrellas} tam="text-xs" /></> : "incompleta"}</span>
            </Link>
          ))}
        </section>
        <section className="tarjeta p-5 md:col-span-2">
          <h2 className="titulo mb-2 text-sm">Highlights</h2>
          {general ? <FormHighlightsAdmin atletaId={id} url={a.highlights_url ?? null} /> : (
            <p className="text-sm">{a.highlights_url ? <a className="underline" href={a.highlights_url} target="_blank" rel="noopener noreferrer">{a.highlights_url}</a> : <span className="text-suave">Sin link de highlights.</span>}</p>
          )}
        </section>
      </div>
      {u.rol === "admin_general" && (
        <form action={cambiarActivo} className="mt-6 flex flex-wrap items-end gap-2">
          <input type="hidden" name="atleta_id" value={id} /><input type="hidden" name="activo" value={a.activo ? "0" : "1"} />
          <div className="flex-1"><label className="etq" htmlFor="motivo">Motivo</label><input id="motivo" name="motivo" className="campo" required /></div>
          <button className="btn btn-sec">{a.activo ? "Desactivar cuenta" : "Reactivar cuenta"}</button>
        </form>
      )}
    </>
  );
}
