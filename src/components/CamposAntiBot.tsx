"use client";
import { useEffect, useState } from "react";

/**
 * Campos invisibles contra bots (van dentro de un <form> público):
 *  - "sitio_web": trampa; una persona no la ve ni la llena, un bot sí.
 *  - "segundos_abierto": segundos que lleva abierto el formulario; un bot lo envía al instante.
 */
export function CamposAntiBot() {
  const [segundos, setSegundos] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
      <label>
        No llenar este campo
        <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
      <input type="hidden" name="segundos_abierto" value={segundos} readOnly />
    </div>
  );
}
