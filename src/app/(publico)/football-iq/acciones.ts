"use server";
import { usuarioActual } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { NIVELES, type NombreNivel } from "@/lib/footballIq/niveles";
import { abrir, armar, calificar, esNivel, firmar, leccionesDe, pregunta, resumir, type EstadoP, type Resumen } from "@/lib/footballIq/evaluacion.server";

/**
 * Football IQ en la cuenta del usuario (Checo 2026-12-30). El navegador solo lee y pide;
 * todo lo que se guarda lo escribe el servidor. Sin sesión, el avance se queda en el aparato.
 */
export type NivelGuardado = { nivel: NombreNivel; acreditado: boolean; mejor: number; puntos: number; traido: boolean };
export type AvanceCuenta = { hechas: string[]; usadas: Record<string, string[]>; niveles: NivelGuardado[] };
export type Ref = { intento: string } | { token: string };
export type Respuesta = { ref: Ref; ok: boolean; correcta: string; porque: string; fin?: Resumen & { score: number | null } };

const POS = ["QB"];
/** El usuario con sesión, si las tablas de Football IQ ya existen; si no, null (modo aparato). */
async function cuenta() {
  const u = await usuarioActual();
  if (!u || u.estado !== "activo") return null;
  const db = supabaseAdmin();
  const { error } = await db.from("fiq_avance").select("usuario_id").limit(1);
  return error ? null : { u, db };
}
type Cuenta = NonNullable<Awaited<ReturnType<typeof cuenta>>>;

async function leer({ u, db }: Cuenta, pos: string): Promise<AvanceCuenta> {
  const [a, n] = await Promise.all([
    db.from("fiq_avance").select("hechas, usadas").eq("usuario_id", u.id).eq("posicion", pos).maybeSingle(),
    db.from("fiq_niveles").select("nivel, acreditado, mejor, puntos, traido_del_aparato").eq("usuario_id", u.id).eq("posicion", pos),
  ]);
  return {
    hechas: a.data?.hechas ?? [], usadas: (a.data?.usadas as Record<string, string[]>) ?? {},
    niveles: (n.data ?? []).map((x) => ({ nivel: x.nivel as NombreNivel, acreditado: x.acreditado, mejor: Number(x.mejor), puntos: Number(x.puntos), traido: x.traido_del_aparato })),
  };
}
const scoreDe = (a: AvanceCuenta) => a.niveles.filter((n) => n.acreditado).reduce((s, n) => s + n.puntos, 0);

/** Avance guardado en la cuenta, o null si no hay sesión (el navegador usa el del aparato). */
export async function cargarAvance(pos: string): Promise<AvanceCuenta | null> {
  if (!POS.includes(pos)) return null;
  const c = await cuenta();
  return c ? leer(c, pos) : null;
}

const todas = (pos: string) => NIVELES.flatMap((n) => leccionesDe(pos, n.nombre));
async function guardarHechas(c: Cuenta, pos: string, hechas: string[], usadas?: Record<string, string[]>) {
  await c.db.from("fiq_avance").upsert({ usuario_id: c.u.id, posicion: pos, hechas, ...(usadas ? { usadas } : {}), actualizado_en: new Date().toISOString() });
}

/** Lección terminada: se guarda en la cuenta. */
export async function leccionHecha(pos: string, id: string): Promise<AvanceCuenta | null> {
  const c = await cuenta();
  if (!c || !todas(pos).includes(id)) return null;
  const a = await leer(c, pos);
  if (!a.hechas.includes(id)) await guardarHechas(c, pos, [...a.hechas, id]);
  return leer(c, pos);
}

/**
 * Al iniciar sesión se conserva lo que avanzó en su aparato: lecciones vistas y niveles abiertos.
 * Un nivel acreditado en el aparato abre el siguiente, pero no da puntos: el Score solo cuenta
 * evaluaciones calificadas aquí.
 */
export async function traerDelAparato(pos: string, local: { hechas: string[]; acreditados: string[] }): Promise<AvanceCuenta | null> {
  const c = await cuenta();
  if (!c) return null;
  const a = await leer(c, pos);
  const validas = local.hechas.filter((h) => todas(pos).includes(h) && !a.hechas.includes(h));
  if (validas.length) await guardarHechas(c, pos, [...a.hechas, ...validas]);
  // Solo niveles en orden: no se puede traer Juvenil sin Infantil.
  const nuevos: NombreNivel[] = [];
  for (const n of NIVELES) {
    const ya = a.niveles.some((x) => x.nivel === n.nombre && x.acreditado);
    if (ya) continue;
    if (!local.acreditados.includes(n.nombre)) break;
    nuevos.push(n.nombre);
  }
  if (nuevos.length) {
    await c.db.from("fiq_niveles").upsert(nuevos.map((n) => ({ usuario_id: c.u.id, posicion: pos, nivel: n, acreditado: true, traido_del_aparato: true, acreditado_en: new Date().toISOString() })), { onConflict: "usuario_id,posicion,nivel", ignoreDuplicates: false });
  }
  return leer(c, pos);
}

/** Empieza una evaluación de 15. Con sesión, revisa que el nivel esté abierto y sus lecciones vistas. */
export async function iniciarIntento(pos: string, nivel: string, usadasAparato: string[] = []) {
  if (!POS.includes(pos) || !esNivel(nivel)) return { error: "Nivel no válido." } as const;
  const c = await cuenta();
  let usadas = usadasAparato;
  if (c) {
    const a = await leer(c, pos);
    const i = NIVELES.findIndex((n) => n.nombre === nivel);
    if (i > 0 && !a.niveles.some((n) => n.nivel === NIVELES[i - 1].nombre && n.acreditado)) return { error: "Primero acredita el nivel anterior." } as const;
    if (leccionesDe(pos, nivel).some((l) => !a.hechas.includes(l))) return { error: "Termina todas las lecciones del nivel." } as const;
    usadas = a.usadas[nivel] ?? [];
  }
  const qs = armar(pos, nivel, usadas);
  if (!qs) return { error: "Este nivel aún no tiene evaluación." } as const;
  const preguntas = qs.map((q) => ({ id: q.id, pregunta: pregunta(pos, nivel, q.id)!.pregunta, opciones: q.opciones }));
  if (!c) return { ref: { token: firmar({ p: pos, n: nivel, q: qs }) } as Ref, preguntas, enCuenta: false };
  const { data, error } = await c.db.from("fiq_intentos").insert({ usuario_id: c.u.id, posicion: pos, nivel, preguntas: qs }).select("id").single();
  if (error) return { error: "No se pudo empezar. Intenta otra vez." } as const;
  return { ref: { intento: data.id } as Ref, preguntas, enCuenta: true };
}

type Estado = { pos: string; n: NombreNivel; q: EstadoP[]; c: Cuenta | null; id?: string };
async function cargar(ref: Ref): Promise<Estado | null> {
  if ("token" in ref) { const f = abrir(ref.token); return f ? { pos: f.p, n: f.n, q: f.q, c: null } : null; }
  const c = await cuenta();
  if (!c) return null;
  const { data } = await c.db.from("fiq_intentos").select("posicion, nivel, preguntas, terminado_en").eq("id", ref.intento).eq("usuario_id", c.u.id).maybeSingle();
  if (!data || data.terminado_en || !esNivel(data.nivel)) return null;
  return { pos: data.posicion, n: data.nivel, q: data.preguntas as EstadoP[], c, id: ref.intento };
}
async function guardarEstado(e: Estado): Promise<Ref> {
  if (!e.c) return { token: firmar({ p: e.pos, n: e.n, q: e.q }) };
  await e.c.db.from("fiq_intentos").update({ preguntas: e.q }).eq("id", e.id!);
  return { intento: e.id! };
}
const siguienteK = (q: EstadoP[]) => q.findIndex((x) => x.ok === undefined);

/** La pregunta ya se ve completa: aquí empieza su reloj (una sola vez). */
export async function preguntaVisible(ref: Ref, k: number): Promise<Ref | null> {
  const e = await cargar(ref);
  if (!e || siguienteK(e.q) !== k) return null;
  if (!e.q[k].m) e.q[k] = { ...e.q[k], m: Date.now() };
  return guardarEstado(e);
}

/** Califica la respuesta k (null = se acabó el tiempo). En la última, cierra el intento y guarda el Score. */
export async function responder(ref: Ref, k: number, opcion: string | null): Promise<Respuesta | { error: string }> {
  const e = await cargar(ref);
  if (!e || siguienteK(e.q) !== k) return { error: "Esta pregunta ya se contestó." };
  const r = calificar(e.pos, e.n, e.q[k], opcion, Date.now());
  e.q[k] = r.q;
  const nuevo = await guardarEstado(e);
  if (siguienteK(e.q) !== -1) return { ref: nuevo, ok: r.q.ok!, correcta: r.correcta, porque: r.porque };
  const fin = resumir(e.pos, e.n, e.q);
  let score: number | null = null;
  if (e.c) {
    const { db, u } = e.c;
    await db.from("fiq_intentos").update({ terminado_en: new Date().toISOString(), aciertos: fin.aciertos, rapidez: fin.rapidez, puntos: fin.puntos }).eq("id", e.id!);
    const { data: ant } = await db.from("fiq_niveles").select("acreditado, traido_del_aparato, mejor, puntos, intentos").eq("usuario_id", u.id).eq("posicion", e.pos).eq("nivel", e.n).maybeSingle();
    const acreditado = !!ant?.acreditado || fin.acredito;
    await db.from("fiq_niveles").upsert({
      usuario_id: u.id, posicion: e.pos, nivel: e.n, acreditado,
      traido_del_aparato: !!ant?.traido_del_aparato && !fin.acredito,
      acreditado_en: fin.acredito && !ant?.acreditado ? new Date().toISOString() : undefined,
      mejor: Math.max(Number(ant?.mejor ?? 0), fin.aciertos / fin.total), puntos: Math.max(Number(ant?.puntos ?? 0), fin.puntos), intentos: (ant?.intentos ?? 0) + 1,
    });
    const a = await leer(e.c, e.pos);
    await guardarHechas(e.c, e.pos, a.hechas, { ...a.usadas, [e.n]: e.q.map((q) => q.id) });
    score = scoreDe(await leer(e.c, e.pos));
  }
  return { ref: nuevo, ok: r.q.ok!, correcta: r.correcta, porque: r.porque, fin: { ...fin, score } };
}
