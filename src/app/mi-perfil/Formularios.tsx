"use client";
import { startTransition, useActionState, useState } from "react";
import { actualizarDeportivo, guardarHighlights, subirFoto } from "./acciones";
import { IconoCamara } from "@/components/Highlights";
import { Aviso } from "@/components/ui";

type Cat = { id: number; liga_id: number; nombre: string };
interface A { nombre_completo: string; fecha_nacimiento: string; liga_id: number | null; categoria_id: number | null; equipo_id: number | null; posicion_principal: string; posicion_secundaria: string | null }

export function FormFoto() {
  const [estado, accion, pendiente] = useActionState(subirFoto, undefined);
  return (
    <form action={accion} className="flex w-full flex-col gap-2">
      <input name="foto" type="file" accept="image/jpeg,image/png,image/webp" className="campo py-2 text-sm" required />
      <button className="btn btn-sec" disabled={pendiente}>{pendiente ? "Subiendo…" : "Cambiar foto"}</button>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
    </form>
  );
}

export function FormDeportivo({ a, ligas, categorias, equipos, posiciones, bloqueado }: { a: A; ligas: { id: number; nombre: string }[]; categorias: Cat[]; equipos: Cat[]; posiciones: { codigo: string; nombre: string }[]; bloqueado: boolean }) {
  const [estado, accion, pendiente] = useActionState(actualizarDeportivo, undefined);
  const [liga, setLiga] = useState(a.liga_id ?? 0);
  const [pos, setPos] = useState(a.posicion_principal);
  return (
    <form className="tarjeta grid gap-4 p-5 md:grid-cols-2"
      onSubmit={(e) => {
        // Sin reinicio del formulario: lo que eligió el atleta se queda a la vista después de guardar
        e.preventDefault();
        if (pos !== a.posicion_principal && !confirm("Se recalcularán tus porcentajes, niveles, estrellas y lugar con el estándar de la nueva posición. Tus resultados no cambian. ¿Continuar?")) return;
        const datos = new FormData(e.currentTarget);
        startTransition(() => accion(datos));
      }}>
      <div><label className="etq" htmlFor="nombre_completo">Nombre completo</label><input id="nombre_completo" name="nombre_completo" defaultValue={a.nombre_completo} className="campo" disabled={bloqueado} /></div>
      <div><label className="etq" htmlFor="fecha_nacimiento">Fecha de nacimiento</label><input id="fecha_nacimiento" name="fecha_nacimiento" type="date" defaultValue={a.fecha_nacimiento} className="campo" disabled={bloqueado} /></div>
      {bloqueado && <p className="text-xs text-suave md:col-span-2">Después de tu primer Combine, para cambiar nombre, documento o fecha de nacimiento escríbele al Administrador.</p>}
      <div><label className="etq" htmlFor="liga_id">Liga</label><select id="liga_id" name="liga_id" required value={liga} onChange={(e) => setLiga(Number(e.target.value))} className="campo">{ligas.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}</select></div>
      <div><label className="etq" htmlFor="categoria_id">Categoría</label><select key={`c${liga}`} id="categoria_id" name="categoria_id" required defaultValue={liga === a.liga_id ? a.categoria_id ?? "" : ""} className="campo"><option value="">Elige tu categoría…</option>{categorias.filter((c) => c.liga_id === liga).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></div>
      <div className="md:col-span-2"><label className="etq" htmlFor="equipo_id">Equipo</label><select key={`e${liga}`} id="equipo_id" name="equipo_id" required defaultValue={liga === a.liga_id ? a.equipo_id ?? "" : ""} className="campo"><option value="">Elige tu equipo…</option>{equipos.filter((q) => q.liga_id === liga).map((q) => <option key={q.id} value={q.id}>{q.nombre}</option>)}</select></div>
      <div><label className="etq" htmlFor="posicion_principal">Posición principal</label><select id="posicion_principal" name="posicion_principal" required value={pos} onChange={(e) => setPos(e.target.value)} className="campo">{posiciones.map((p) => <option key={p.codigo} value={p.codigo}>{p.codigo} · {p.nombre}</option>)}</select></div>
      <div><label className="etq" htmlFor="posicion_secundaria">Posición secundaria</label><select id="posicion_secundaria" name="posicion_secundaria" defaultValue={a.posicion_secundaria ?? ""} className="campo"><option value="">Ninguna</option>{posiciones.map((p) => <option key={p.codigo} value={p.codigo}>{p.codigo} · {p.nombre}</option>)}</select></div>
      {pos !== a.posicion_principal && <div className="md:col-span-2"><Aviso>Se recalcularán tus porcentajes, niveles, estrellas y lugar con el estándar de la nueva posición. Tus resultados no cambian.</Aviso></div>}
      {estado?.error && <div className="md:col-span-2"><Aviso tipo="error">{estado.error}</Aviso></div>}
      {estado?.ok && <div className="md:col-span-2"><Aviso tipo="ok">{estado.ok}</Aviso></div>}
      <button className="btn btn-marca md:col-span-2" disabled={pendiente}>Guardar cambios</button>
    </form>
  );
}

export function FormHighlights({ url }: { url: string | null }) {
  const [estado, accion, pendiente] = useActionState(guardarHighlights, undefined);
  return (
    <form action={accion} className="tarjeta flex flex-col gap-3 p-5">
      <div className="flex items-center gap-2">
        <span className={url ? "" : "text-suave"}><IconoCamara tam={26} activo={!!url} /></span>
        <h2 className="titulo text-sm">{url ? "Mis highlights" : "Agregar highlights"}</h2>
      </div>
      <p className="text-xs text-suave">Un solo link a donde tienes tus videos: YouTube, Hudl, Instagram, TikTok, Google Drive o Vimeo. Solo guardamos el link. Actualízalo cada temporada.</p>
      <input name="highlights_url" type="text" inputMode="url" autoComplete="url" defaultValue={url ?? ""} key={url ?? ""} placeholder="https://…" maxLength={500} className="campo" />
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-marca" disabled={pendiente}>{pendiente ? "Guardando…" : "Guardar link"}</button>
        {url && <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-sec">Probar link</a>}
        {url && <button name="quitar" value="1" className="btn btn-sec" disabled={pendiente}>Quitar</button>}
      </div>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
    </form>
  );
}
