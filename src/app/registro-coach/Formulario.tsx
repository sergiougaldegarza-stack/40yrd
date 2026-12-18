"use client";
import { startTransition, useActionState, useRef, useState } from "react";
import { FileText } from "lucide-react";
import { FECHA_LEGAL, partesLegales, TITULO_LEGAL } from "@/lib/documentoLegal";
import { DocumentoLegal } from "@/components/DocumentoLegal";
import { PUESTOS_COACH } from "@/lib/validacion";
import { registrarCoach } from "./acciones";
import { Aviso } from "@/components/ui";
import { CampoContrasena } from "@/components/CampoContrasena";
import { CamposAntiBot } from "@/components/CamposAntiBot";

function Campo({ nombre, etiqueta, error, children }: { nombre: string; etiqueta: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="etq" htmlFor={nombre}>{etiqueta}</label>
      {children}
      {error && <p className="mt-1 text-xs text-bajo">{error}</p>}
    </div>
  );
}

export function FormularioCoach() {
  const [estado, accion, pendiente] = useActionState(registrarCoach, undefined);
  const [leido, setLeido] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const e = estado?.errores ?? {};

  if (estado?.ok)
    return (
      <div className="tarjeta p-6">
        <h2 className="titulo mb-2 text-lg text-marca">¡Solicitud recibida!</h2>
        <p>Enviamos un enlace a <b>{estado.correo}</b>. Ábrelo para confirmar tu correo. Después verificamos tu credencial y te avisamos ahí mismo en cuanto tu acceso quede aprobado.</p>
        <p className="mt-2 text-suave">Mientras tanto puedes consultar el TOP 25, el Ranking y los perfiles públicos de los atletas.</p>
      </div>
    );

  return (
    <form className="flex flex-col gap-6" onSubmit={(ev) => { ev.preventDefault(); const datos = new FormData(ev.currentTarget); startTransition(() => accion(datos)); }}>
        <CamposAntiBot />
      <fieldset className="tarjeta grid gap-4 p-5 md:grid-cols-2">
        <legend className="titulo px-1 text-sm text-marca">Tus datos</legend>
        <div className="md:col-span-2"><Campo nombre="nombre" etiqueta="Nombre completo" error={e.nombre}><input id="nombre" name="nombre" className="campo" required maxLength={150} /></Campo></div>
        <Campo nombre="correo" etiqueta="Correo institucional o personal (con este entras)" error={e.correo}><input id="correo" name="correo" type="email" className="campo" required autoComplete="email" maxLength={150} /></Campo>
        <Campo nombre="pais" etiqueta="País"><select id="pais" name="pais" className="campo" defaultValue="MX"><option value="MX">México</option><option value="US">Estados Unidos</option><option value="CA">Canadá</option><option value="CO">Colombia</option><option value="ES">España</option><option value="AR">Argentina</option></select></Campo>
        <Campo nombre="ciudad" etiqueta="Ciudad" error={e.ciudad}><input id="ciudad" name="ciudad" className="campo" required maxLength={80} /></Campo>
      </fieldset>

      <fieldset className="tarjeta grid gap-4 p-5 md:grid-cols-2">
        <legend className="titulo px-1 text-sm text-marca">Dónde entrenas</legend>
        <div className="md:col-span-2"><Campo nombre="organizacion" etiqueta="Escuela, universidad, preparatoria, club u organización" error={e.organizacion}><input id="organizacion" name="organizacion" className="campo" required maxLength={150} /></Campo></div>
        <Campo nombre="puesto" etiqueta="Puesto" error={e.puesto}>
          <select id="puesto" name="puesto" className="campo" required defaultValue=""><option value="" disabled>Elige</option>{PUESTOS_COACH.map((p) => <option key={p}>{p}</option>)}</select>
        </Campo>
        <Campo nombre="credencial" etiqueta="Credencial que te acredite (foto o PDF, máx. 5 MB)" error={e.credencial}>
          <input id="credencial" name="credencial" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="campo py-2 text-sm" required />
        </Campo>
        <p className="-mt-2 text-xs text-suave md:col-span-2">Credencial de tu escuela, universidad o preparatoria, o la que te acredite como miembro de una organización. Solo la ve el Administrador para verificarte.</p>
      </fieldset>

      <fieldset className="tarjeta grid gap-4 p-5 md:grid-cols-2">
        <legend className="titulo px-1 text-sm text-marca">Contraseña</legend>
        <Campo nombre="contrasena" etiqueta="Contraseña" error={e.contrasena}><CampoContrasena id="contrasena" autoComplete="new-password" minLength={10} /></Campo>
        <Campo nombre="confirma" etiqueta="Confirma la contraseña" error={e.confirma}><CampoContrasena id="confirma" autoComplete="new-password" minLength={10} /></Campo>
        <p className="-mt-2 text-xs text-suave md:col-span-2">Mínimo 10 caracteres, con letras y números.</p>
      </fieldset>

      <fieldset className="tarjeta flex flex-col gap-3 p-5 text-sm">
        <legend className="titulo px-1 text-sm text-marca">Consentimiento</legend>
        <button type="button" onClick={() => dialogo.current?.showModal()} className="btn btn-sec w-fit">
          <FileText size={16} aria-hidden /> {leido ? "Volver a leer" : "Leer"} los Términos y el Aviso de Privacidad
        </button>
        <label className={`flex items-start gap-3 ${leido ? "" : "opacity-50"}`}>
          <input type="checkbox" name="acepta_todo" required disabled={!leido} className="mt-1 h-5 w-5 shrink-0 accent-[#00c795]" />
          <span>
            Acepto el Aviso de Privacidad y los Términos y Condiciones de 40 YRD. Antes de mi primera descarga de Coach Data aceptaré también las Reglas para Coaches (Parte V).
            {!leido && <span className="block text-xs text-suave">Primero abre y lee el documento para poder marcar la casilla.</span>}
            {e.acepta_todo && <span className="block text-xs text-bajo">{e.acepta_todo}</span>}
          </span>
        </label>
        <dialog ref={dialogo} onClose={() => setLeido(true)} className="m-auto max-h-[85vh] w-[min(42rem,92vw)] rounded-2xl border border-borde bg-[#0f172a] p-0 text-texto backdrop:bg-black/70">
          <div className="flex max-h-[85vh] flex-col">
            <div className="border-b border-borde p-5">
              <h2 className="titulo text-lg text-marca">{TITULO_LEGAL}</h2>
              <p className="mt-1 text-xs text-suave">Versión 1.0 · {FECHA_LEGAL} · También en <a href="/privacidad" target="_blank" className="text-marca underline">40yrd.mx/privacidad</a></p>
            </div>
            <div className="barra-fina flex flex-col gap-3 overflow-y-auto p-5 text-sm">
              <DocumentoLegal compacto bloques={partesLegales("Parte I", "Parte II", "Parte III", "Parte IV", "Parte V")} />
            </div>
            <div className="border-t border-borde p-4">
              <button type="button" onClick={() => dialogo.current?.close()} className="btn btn-marca w-full">He leído el documento · Cerrar</button>
            </div>
          </div>
        </dialog>
      </fieldset>

      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {Object.keys(e).length > 0 && <Aviso tipo="error">Revisa los campos marcados en rojo.</Aviso>}
      <button className="btn btn-marca" disabled={pendiente}>{pendiente ? "Enviando…" : "Enviar solicitud"}</button>
    </form>
  );
}
