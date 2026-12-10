import Link from "next/link";
import { usuarioActual } from "@/lib/auth";
import { supabasePublico, supabaseServidor } from "@/lib/supabase/server";
import { perfilPublico, porArea, type ResultadoPublico } from "@/lib/datos";
import { estatura, fotoUrl, resultado } from "@/lib/formato";
import { AREA_DE, PRUEBAS, PRUEBAS_TIEMPO, type CodigoPrueba } from "@/lib/scoring";
import { Encabezado, Vacio } from "@/components/ui";
import { Selector } from "./Selector";
import { Comparativo, type Lado, type Renglon } from "./Comparativo";

export const metadata = { title: "1 vs 1" };
const uuid = /^[0-9a-f-]{36}$/;

/** 1 vs 1 (Checo 2026-12-10): solo usuarios con sesión; cualquier atleta contra cualquiera. */
export default async function UnoVsUno({ searchParams }: PageProps<"/1vs1">) {
  const u = await usuarioActual();
  if (!u || u.estado !== "activo") {
    return (
      <>
        <Encabezado icono="vs" etiqueta="Exclusivo con cuenta" titulo="1 vs 1" subtitulo="Compara tus medidas y tus marcas del Combine contra cualquier atleta." />
        <Vacio icono="vs" titulo="Entra a tu cuenta para usar 1 vs 1" texto="Es una función exclusiva para quienes tienen su perfil en 40 YRD.">
          <div className="mt-2 flex flex-wrap justify-center gap-2"><Link href="/entrar" className="btn">Entrar</Link><Link href="/registro" className="btn btn-sec">Pre-registro</Link></div>
        </Vacio>
      </>
    );
  }

  const sp = await searchParams;
  const { data: lista } = await supabasePublico().from("v_ranking").select("atleta_id, nombre_completo, posicion").order("nombre_completo");
  const atletas = (lista ?? []).map((x) => ({ id: x.atleta_id as string, nombre: x.nombre_completo as string, posicion: x.posicion as string }));
  if (atletas.length < 2) {
    return (<><Encabezado icono="vs" titulo="1 vs 1" /><Vacio icono="vs" titulo="Aún no hay suficientes atletas con resultados" texto="Se necesitan al menos dos atletas con un Combine publicado." /></>);
  }
  const existe = (id: unknown) => typeof id === "string" && uuid.test(id) && atletas.some((x) => x.id === id);
  // Un atleta empieza comparándose a sí mismo.
  let propio: string | null = null;
  if (u.rol === "atleta") {
    const { data } = await (await supabaseServidor()).from("atletas").select("id").eq("usuario_id", u.id).maybeSingle();
    propio = existe(data?.id) ? data!.id : null;
  }
  const a = existe(sp.a) ? String(sp.a) : propio ?? atletas[0].id;
  const b = existe(sp.b) && sp.b !== a ? String(sp.b) : atletas.find((x) => x.id !== a)!.id;

  const [pa, pb] = await Promise.all([perfilPublico(a), perfilPublico(b)]);
  if (!pa || !pb) return <Vacio icono="vs" titulo="No se encontró uno de los atletas" />;
  const ua = pa.evaluaciones.find((e) => e.completa) ?? pa.evaluaciones[0];
  const ub = pb.evaluaciones.find((e) => e.completa) ?? pb.evaluaciones[0];

  const lado = (p: NonNullable<typeof pa>, ev: typeof ua): Lado => ({
    id: p.atleta.id, nombre: p.atleta.nombre_completo, foto: fotoUrl(p.atleta.foto_path), posicion: p.atleta.posicion_principal,
    equipo: p.atleta.equipo, liga: p.atleta.liga, anio: p.atleta.anio_nacimiento, lugar: p.lugar,
    puntuacion: ev ? Number(ev.puntuacion) : null, estrellas: ev?.estrellas ?? null,
    combine: ev ? `Combine ${ev.ciudad} ${new Date(ev.fecha).getFullYear()}` : null,
    areas: porArea(ev?.resultados ?? []),
  });
  const ma = pa.medidas, mb = pb.medidas;
  const pulg = (v: number | null | undefined) => (v ? `${v}"` : "—");
  const medidas: Renglon[] = [
    { etiqueta: "Estatura", a: estatura(ma?.estatura_pulg), b: estatura(mb?.estatura_pulg), gana: null },
    { etiqueta: "Peso", a: ma ? `${Math.round(ma.peso_lb)} lb` : "—", b: mb ? `${Math.round(mb.peso_lb)} lb` : "—", gana: null },
    { etiqueta: "Brazo", a: pulg(ma?.brazo_pulg), b: pulg(mb?.brazo_pulg), gana: null },
    { etiqueta: "Mano", a: pulg(ma?.mano_pulg), b: pulg(mb?.mano_pulg), gana: null },
    { etiqueta: "Wingspan", a: pulg(ma?.wingspan_pulg), b: pulg(mb?.wingspan_pulg), gana: null },
  ];
  const nombre = new Map((pa.pruebas as { codigo: string; nombre: string }[]).map((p) => [p.codigo, p.nombre]));
  const buscar = (ev: typeof ua, c: CodigoPrueba) => ev?.resultados.find((r: ResultadoPublico) => r.prueba_codigo === c);
  const texto = (r: ResultadoPublico | undefined) => (!r ? "—" : r.nr ? "NR" : resultado(r.prueba_codigo, r.mejor, { carga: r.carga_mejor, reps: r.reps_mejor }));
  const pruebas: Renglon[] = PRUEBAS.map((c) => {
    const ra = buscar(ua, c), rb = buscar(ub, c);
    const va = ra && !ra.nr && ra.mejor != null ? Number(ra.mejor) : null;
    const vb = rb && !rb.nr && rb.mejor != null ? Number(rb.mejor) : null;
    const menor = PRUEBAS_TIEMPO.includes(c);
    let gana: Renglon["gana"] = null;
    if (va != null && vb != null) gana = va === vb ? "empate" : (menor ? va < vb : va > vb) ? "a" : "b";
    else if (va != null) gana = "a";
    else if (vb != null) gana = "b";
    return { etiqueta: nombre.get(c) ?? c, area: AREA_DE[c], a: texto(ra), b: texto(rb), gana };
  });
  const A = lado(pa, ua), B = lado(pb, ub);
  const total: Renglon = {
    etiqueta: "Puntuación", a: A.puntuacion?.toFixed(1) ?? "—", b: B.puntuacion?.toFixed(1) ?? "—",
    gana: A.puntuacion == null || B.puntuacion == null ? null : A.puntuacion === B.puntuacion ? "empate" : A.puntuacion > B.puntuacion ? "a" : "b",
  };
  const aviso = A.posicion !== B.posicion
    ? `Posiciones distintas (${A.posicion.replace("OL_", "OL ")} vs ${B.posicion.replace("OL_", "OL ")}): las marcas se comparan directo; la puntuación de cada uno se calcula contra el estándar de su posición.`
    : null;

  return (
    <>
      <Encabezado icono="vs" etiqueta="Exclusivo con cuenta" titulo="1 vs 1" subtitulo="Compara medidas y marcas del Combine más reciente de dos atletas. Resaltado = gana ese renglón." />
      <Selector a={a} b={b} atletas={atletas} />
      <Comparativo a={A} b={B} medidas={medidas} pruebas={pruebas} total={total} aviso={aviso} />
    </>
  );
}
