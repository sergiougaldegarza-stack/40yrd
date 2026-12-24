import Link from "next/link";
import { requiereRol } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Aviso, Avatar, Encabezado, Estrellas } from "@/components/ui";
import { fecha } from "@/lib/formato";
import { FormDeportivo, FormFoto, FormHighlights } from "./Formularios";
import { InscribirCombine } from "@/components/InscribirCombine";
import { combinesParaAtleta, guiaPlayeras } from "@/lib/inscripcionEnLinea";
import { transferenciaConfigurada } from "@/lib/transferencia";
import { mpConfigurado } from "@/lib/mercadoPago";

export const metadata = { title: "Mi perfil" };

export default async function MiPerfil({ searchParams }: PageProps<"/mi-perfil">) {
  const u = await requiereRol("atleta");
  const sp = await searchParams;
  const sb = supabaseAdmin();
  const { data: a } = await sb.from("atletas").select("*, evaluaciones(id, estado, puntuacion, estrellas, completa, combines(nombre, fecha))").eq("usuario_id", u.id).single();
  if (!a) return <Aviso tipo="error">No encontramos tu perfil.</Aviso>;
  const [{ data: ligas }, { data: categorias }, { data: equipos }, { data: posiciones }, { data: publico }] = await Promise.all([
    sb.from("ligas").select("id, nombre").eq("aprobada", true).order("nombre"),
    sb.from("categorias").select("id, liga_id, nombre").order("orden"),
    sb.from("equipos").select("id, liga_id, nombre").or(`aprobado.eq.true,id.eq.${a.equipo_id ?? 0}`).order("nombre"),
    sb.from("posiciones").select("codigo, nombre").order("orden"),
    sb.from("v_atletas_publicos").select("id").eq("id", a.id).maybeSingle(),
  ]);
  const mp = mpConfigurado(), transf = transferenciaConfigurada();
  const abiertos = mp || transf ? await combinesParaAtleta(a.id) : [];
  const guia = abiertos.length ? await guiaPlayeras() : null;
  type Ev = { id: string; estado: string; puntuacion: number; estrellas: number; completa: boolean; combines: { nombre: string; fecha: string } };
  const publicadas = ((a.evaluaciones ?? []) as Ev[]).filter((e) => e.estado === "publicada");
  const yaTuvoCombine = (a.evaluaciones ?? []).length > 0;
  return (
    <>
      <Encabezado icono="perfil" etiqueta="Mi cuenta" titulo="Mi perfil" subtitulo={publico ? "Tu perfil es público" : "Tu perfil está en Pre-registro (no es público todavía)"}>
        {publico && <Link href={`/atletas/${a.id}`} className="btn btn-marca">Ver mi perfil público</Link>}
      </Encabezado>
      {sp.bienvenida && <div className="mb-4"><Aviso tipo="ok">¡Correo confirmado! Tu Pre-registro está activo.</Aviso></div>}
      {!publico && (
        <div className="mb-4"><Aviso>Tu perfil se publica cuando tienes Ficha Combine, la hoja de consentimiento firmada por tu tutor y tu primera evaluación publicada.</Aviso></div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="tarjeta flex flex-col items-center gap-3 p-5 text-center">
          <Avatar nombre={a.nombre_completo} foto={a.foto_path} pais={a.pais} tam={96} />
          <p className="titulo text-lg">{a.nombre_completo}</p>
          <p className="text-sm text-suave">{a.tipo_documento} {a.numero_documento} · {fecha(a.fecha_nacimiento)}</p>
          <FormFoto />
        </section>
        <section className="tarjeta p-5">
          <h2 className="titulo mb-3 text-sm">Mis Combines</h2>
          {publicadas.length === 0 ? <p className="text-sm text-suave">Aún no tienes resultados publicados.</p> : publicadas.map((e) => (
            <p key={e.id} className="flex justify-between border-t border-borde py-2 text-sm first:border-0"><span>{e.combines.nombre} · {fecha(e.combines.fecha)}</span><span className="num">{Number(e.puntuacion).toFixed(1)} <Estrellas n={e.estrellas} tam="text-xs" /></span></p>
          ))}
        </section>
      </div>
      {(mp || transf) && <div className="mt-4"><InscribirCombine combines={abiertos} guia={guia} mp={mp} transf={transf} /></div>}
      <div className="mt-4"><FormHighlights url={a.highlights_url ?? null} /></div>
      <section className="mt-6">
        <h2 className="titulo mb-3 text-lg">Mis datos</h2>
        <FormDeportivo a={a} ligas={ligas ?? []} categorias={categorias ?? []} equipos={equipos ?? []} posiciones={posiciones ?? []} bloqueado={yaTuvoCombine} />
      </section>
    </>
  );
}
