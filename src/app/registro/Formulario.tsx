"use client";
import { startTransition, useActionState, useRef, useState } from "react";
import { FileText } from "lucide-react";
import { AVISO_PROVISIONAL, SECCIONES_LEGALES, TITULO_LEGAL } from "@/lib/textoLegal";
import { preRegistrar } from "./acciones";
import { Aviso } from "@/components/ui";
import { edadEn } from "@/lib/validacion";
import { CampoContrasena } from "@/components/CampoContrasena";
import { InscribirCombine } from "@/components/InscribirCombine";
import { CamposAntiBot } from "@/components/CamposAntiBot";

type Cat = { id: number; liga_id: number; nombre: string };
interface Props {
  ligas: { id: number; nombre: string }[];
  categorias: Cat[];
  equipos: Cat[];
  posiciones: { codigo: string; nombre: string }[];
}

function Campo({ nombre, etiqueta, error, children }: { nombre: string; etiqueta: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="etq" htmlFor={nombre}>{etiqueta}</label>
      {children}
      {error && <p className="mt-1 text-xs text-bajo">{error}</p>}
    </div>
  );
}

export function FormularioRegistro({ ligas, categorias, equipos, posiciones }: Props) {
  const [estado, accion, pendiente] = useActionState(preRegistrar, undefined);
  const [liga, setLiga] = useState<number | "">("");
  const [nac, setNac] = useState("");
  const [tipoCorreo, setTipoCorreo] = useState("Atleta");
  const [leido, setLeido] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const [equipoOtro, setEquipoOtro] = useState(false);
  const [tipoDoc, setTipoDoc] = useState("CURP");
  const menor = nac ? edadEn(nac) < 18 : false;
  const conTutor = menor || tipoCorreo !== "Atleta";
  const e = estado?.errores ?? {};

  if (estado?.ok)
    return (
      <div className="flex flex-col gap-4">
        <div className="tarjeta p-6">
          <h2 className="titulo mb-2 text-lg text-marca">¡Pre-registro recibido!</h2>
          <p>Enviamos un enlace a <b>{estado.correo}</b>. Ábrelo para confirmar el correo y activar la cuenta.</p>
          <p className="mt-2 text-suave">Para entrar se usa la CURP (o el pasaporte, si es extranjero) y la contraseña que elegiste. Tu perfil se vuelve público después de tu primer Combine, con la hoja de consentimiento firmada.</p>
        </div>
        {(estado.combines?.length ?? 0) > 0 && <InscribirCombine combines={estado.combines!} pase={estado.pase} mp={estado.mp} transf={estado.transf} titulo="Aparta tu lugar: paga tu Combine" />}
      </div>
    );

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(ev) => {
        // Se envía a mano para que, si hay errores, el formulario no se borre.
        ev.preventDefault();
        const datos = new FormData(ev.currentTarget);
        startTransition(() => accion(datos));
      }}
    >
        <CamposAntiBot />
      <fieldset className="tarjeta grid gap-4 p-5 md:grid-cols-2">
        <legend className="titulo px-1 text-sm text-marca">Datos del atleta</legend>
        <div className="md:col-span-2"><Campo nombre="nombre_completo" etiqueta="Nombre completo" error={e.nombre_completo}><input id="nombre_completo" name="nombre_completo" className="campo" required maxLength={150} /></Campo></div>
        <Campo nombre="tipo_documento" etiqueta="Nacionalidad">
          <select id="tipo_documento" name="tipo_documento" className="campo" value={tipoDoc} onChange={(ev) => setTipoDoc(ev.target.value)}>
            <option value="CURP">Mexicana</option>
            <option value="PASAPORTE">Extranjera</option>
          </select>
        </Campo>
        {tipoDoc === "CURP" ? (
          <Campo key="curp" nombre="numero_documento" etiqueta="CURP" error={e.numero_documento}><input id="numero_documento" name="numero_documento" className="campo uppercase" placeholder="18 caracteres" required minLength={18} maxLength={18} /></Campo>
        ) : (
          <Campo key="pasaporte" nombre="numero_documento" etiqueta="Número de pasaporte (solo extranjeros)" error={e.numero_documento}><input id="numero_documento" name="numero_documento" className="campo uppercase" required maxLength={30} /></Campo>
        )}
        <Campo nombre="fecha_nacimiento" etiqueta="Fecha de nacimiento" error={e.fecha_nacimiento}><input id="fecha_nacimiento" name="fecha_nacimiento" type="date" className="campo" required value={nac} onChange={(ev) => setNac(ev.target.value)} /></Campo>
        <Campo nombre="pais" etiqueta="País"><select id="pais" name="pais" className="campo" defaultValue="MX"><option value="MX">México</option><option value="US">Estados Unidos</option><option value="CA">Canadá</option><option value="CO">Colombia</option><option value="ES">España</option><option value="AR">Argentina</option></select></Campo>
        <Campo nombre="ciudad" etiqueta="Ciudad"><input id="ciudad" name="ciudad" className="campo" /></Campo>
      </fieldset>

      <fieldset className="tarjeta grid gap-4 p-5 md:grid-cols-2">
        <legend className="titulo px-1 text-sm text-marca">Datos deportivos</legend>
        <Campo nombre="liga_id" etiqueta="Liga" error={e.liga_id}>
          <select id="liga_id" name="liga_id" className="campo" required value={liga} onChange={(ev) => setLiga(Number(ev.target.value) || "")}>
            <option value="">Elige…</option>{ligas.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
          </select>
        </Campo>
        <Campo nombre="categoria_id" etiqueta="Categoría" error={e.categoria_id}>
          <select key={`c${liga}`} id="categoria_id" name="categoria_id" className="campo" required><option value="">Elige…</option>{categorias.filter((c) => c.liga_id === liga).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>
        </Campo>
        <div className="md:col-span-2">
          <Campo nombre="equipo_id" etiqueta="Equipo" error={e.equipo_id}>
            {!equipoOtro ? (
              <select key={`e${liga}`} id="equipo_id" name="equipo_id" className="campo" required onChange={(ev) => setEquipoOtro(ev.target.value === "otro")}>
                <option value="">Elige…</option>{equipos.filter((q) => q.liga_id === liga).map((q) => <option key={q.id} value={q.id}>{q.nombre}</option>)}
                <option value="otro">Mi equipo no está en la lista…</option>
              </select>
            ) : (
              <input id="equipo_nuevo" name="equipo_nuevo" className="campo uppercase" placeholder="Escribe el nombre de tu equipo" required />
            )}
          </Campo>
          {equipoOtro && <p className="mt-1 text-xs text-suave">El Administrador revisará y aprobará el equipo nuevo.</p>}
        </div>
        <Campo nombre="posicion_principal" etiqueta="Posición principal" error={e.posicion_principal}><select id="posicion_principal" name="posicion_principal" className="campo" required><option value="">Elige…</option>{posiciones.map((p) => <option key={p.codigo} value={p.codigo}>{p.codigo.replace("OL_", "OL ")} · {p.nombre}</option>)}</select></Campo>
        <Campo nombre="posicion_secundaria" etiqueta="Posición secundaria (opcional)" error={e.posicion_secundaria}><select id="posicion_secundaria" name="posicion_secundaria" className="campo"><option value="">Ninguna</option>{posiciones.map((p) => <option key={p.codigo} value={p.codigo}>{p.codigo.replace("OL_", "OL ")} · {p.nombre}</option>)}</select></Campo>
        <div className="md:col-span-2">
          <Campo nombre="highlights_url" etiqueta="Link de highlights (opcional)" error={e.highlights_url}><input id="highlights_url" name="highlights_url" type="text" inputMode="url" autoComplete="url" className="campo" placeholder="https://… (YouTube, Hudl, Instagram, TikTok, Drive, Vimeo)" maxLength={500} /></Campo>
          <p className="mt-1 text-xs text-suave">Pega el link donde tienes tus videos. Solo guardamos el link; puedes agregarlo o cambiarlo después desde Mi perfil.</p>
        </div>
      </fieldset>

      <fieldset className="tarjeta grid gap-4 p-5 md:grid-cols-2">
        <legend className="titulo px-1 text-sm text-marca">Correo y tutor</legend>
        {menor && <div className="md:col-span-2"><Aviso>Como el atleta es menor de edad, la cuenta se registra con el correo de su padre, madre o tutor, quien acepta el Aviso de Privacidad.</Aviso></div>}
        <Campo nombre="tipo_correo" etiqueta="¿De quién es el correo?" error={e.tipo_correo}>
          <select id="tipo_correo" name="tipo_correo" className="campo" value={menor && tipoCorreo === "Atleta" ? "Madre" : tipoCorreo} onChange={(ev) => setTipoCorreo(ev.target.value)}>
            {!menor && <option value="Atleta">Del atleta</option>}<option value="Padre">Del padre</option><option value="Madre">De la madre</option><option value="Tutor">Del tutor</option>
          </select>
        </Campo>
        <Campo nombre="correo" etiqueta="Correo electrónico" error={e.correo}><input id="correo" name="correo" type="email" className="campo" required /></Campo>
        {conTutor && (<>
          <Campo nombre="tutor_nombre" etiqueta="Nombre del padre, madre o tutor" error={e.tutor_nombre}><input id="tutor_nombre" name="tutor_nombre" className="campo" required /></Campo>
          <Campo nombre="tutor_relacion" etiqueta="Relación con el atleta" error={e.tutor_relacion}><select id="tutor_relacion" name="tutor_relacion" className="campo"><option>Madre</option><option>Padre</option><option>Tutor</option></select></Campo>
        </>)}
        <div className="grid gap-4 md:col-span-2 md:grid-cols-2">
          <Campo nombre="contrasena" etiqueta="Contraseña" error={e.contrasena}><CampoContrasena id="contrasena" autoComplete="new-password" minLength={10} /></Campo>
          <Campo nombre="confirma" etiqueta="Confirma la contraseña" error={e.confirma}><CampoContrasena id="confirma" autoComplete="new-password" minLength={10} /></Campo>
          <p className="-mt-2 text-xs text-suave md:col-span-2">Mínimo 10 caracteres, con letras y números.</p>
        </div>
      </fieldset>

      <fieldset className="tarjeta flex flex-col gap-3 p-5 text-sm">
        <legend className="titulo px-1 text-sm text-marca">Consentimiento</legend>
        {/* Consentimiento único (Checo 2026-12-10): primero se lee el documento en una ventana; al cerrarla se habilita la casilla. */}
        <button type="button" onClick={() => dialogo.current?.showModal()} className="btn btn-sec w-fit">
          <FileText size={16} aria-hidden /> {leido ? "Volver a leer" : "Leer"} los Términos y el Aviso de Privacidad
        </button>
        <label className={`flex items-start gap-3 ${leido ? "" : "opacity-50"}`}>
          <input type="checkbox" name="acepta_todo" required disabled={!leido} className="mt-1 h-5 w-5 shrink-0 accent-[#00c795]" />
          <span>
            {conTutor ? "Como padre, madre o tutor del atleta, acepto" : "Acepto"} los Términos de Uso y el Aviso de Privacidad, y autorizo el tratamiento de los datos, el uso de la imagen del atleta en la plataforma, que sus resultados se compartan con Coaches aprobados y recibir avisos de próximos Combines.
            {!leido && <span className="block text-xs text-suave">Primero abre y lee el documento para poder marcar la casilla.</span>}
            {(e.acepta_terminos || e.acepta_aviso) && <span className="block text-xs text-bajo">Debes aceptar el consentimiento para continuar</span>}
          </span>
        </label>
        <p className="text-xs text-suave">El perfil se vuelve público cuando se publican los resultados del atleta en un Combine.</p>
        <dialog ref={dialogo} onClose={() => setLeido(true)} className="m-auto max-h-[85vh] w-[min(42rem,92vw)] rounded-2xl border border-borde bg-[#0f172a] p-0 text-texto backdrop:bg-black/70">
          <div className="flex max-h-[85vh] flex-col">
            <div className="border-b border-borde p-5">
              <h2 className="titulo text-lg text-marca">{TITULO_LEGAL}</h2>
              <p className="mt-1 text-xs text-normal">{AVISO_PROVISIONAL}</p>
            </div>
            <div className="barra-fina flex flex-col gap-3 overflow-y-auto p-5 text-sm">
              {SECCIONES_LEGALES.map((x) => <div key={x.titulo}><h3 className="font-semibold text-marca">{x.titulo}</h3><p className="text-suave">{x.texto}</p></div>)}
            </div>
            <div className="border-t border-borde p-4">
              <button type="button" onClick={() => dialogo.current?.close()} className="btn btn-marca w-full">He leído el documento · Cerrar</button>
            </div>
          </div>
        </dialog>
      </fieldset>

      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {Object.keys(e).length > 0 && <Aviso tipo="error">Revisa los campos marcados en rojo.</Aviso>}
      <button className="btn btn-marca" disabled={pendiente}>{pendiente ? "Enviando…" : "Enviar Pre-registro"}</button>
    </form>
  );
}
