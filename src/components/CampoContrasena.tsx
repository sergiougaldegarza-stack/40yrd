"use client";
import { useState } from "react";

/** Campo de contraseña con botón de ojo para mostrar u ocultar lo escrito. */
export function CampoContrasena({ id, name, autoComplete, minLength }: { id: string; name?: string; autoComplete: string; minLength?: number }) {
  const [ver, setVer] = useState(false);
  return (
    <div className="relative">
      <input id={id} name={name ?? id} type={ver ? "text" : "password"} className="campo pr-11" autoComplete={autoComplete} minLength={minLength} required />
      <button
        type="button"
        onClick={() => setVer((v) => !v)}
        aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
        title={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-suave hover:text-marca"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {ver && <path d="M3 3l18 18" />}
        </svg>
      </button>
    </div>
  );
}
