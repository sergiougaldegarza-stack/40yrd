"use client";
import { useActionState, useEffect, useState } from "react";
import QRCode from "qrcode";
import { configurarFieldRecord } from "../../acciones";
import { Aviso } from "@/components/ui";

export function FormFieldRecord({ combineId, activo, clave, sugerida, enlaceStaff, claveDeHoy }: { combineId: string; activo: boolean; clave: string | null; sugerida: string; enlaceStaff: string | null; claveDeHoy: boolean }) {
  const [estado, accion, pendiente] = useActionState(configurarFieldRecord, undefined);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <form action={accion} className="flex items-end gap-2">
          <input type="hidden" name="combine_id" value={combineId} />
          <input type="hidden" name="accion" value="clave" />
          <div>
            <label className="etq" htmlFor="clave">Clave del día para las tabletas (7 letras o números)</label>
            <input id="clave" name="clave" defaultValue={clave ?? sugerida} maxLength={7} required autoComplete="off"
              className="campo num w-44 text-center text-2xl font-black uppercase tracking-[0.2em]" />
          </div>
          <button className="btn btn-sec" disabled={pendiente}>{activo ? "Cambiar clave" : "Activar"}</button>
        </form>
        {activo && <a href={`/field/abrir/${combineId}`} className="btn btn-marca">▶ Abrir Field Record</a>}
        {activo && (
          <form action={accion}>
            <input type="hidden" name="combine_id" value={combineId} />
            <input type="hidden" name="accion" value="apagar" />
            <button className="btn text-bajo" disabled={pendiente}>Apagar</button>
          </form>
        )}
      </div>
      {activo && !claveDeHoy && <Aviso tipo="error">La clave no es de hoy: la clave y el QR solo funcionan el día en que se guardan o el día del Combine. Presiona <b>Cambiar clave</b> para activarla hoy (puedes dejar la misma).</Aviso>}
      {activo && enlaceStaff && claveDeHoy && <EnlaceStaff ruta={enlaceStaff} />}
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
    </div>
  );
}

/** QR y enlace para que el staff entre desde su celular o tableta sin teclear la clave (Checo 2026-12-16). */
function EnlaceStaff({ ruta }: { ruta: string }) {
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    const u = `${window.location.origin}${ruta}`;
    QRCode.toDataURL(u, { margin: 1, width: 360, color: { dark: "#0f172a", light: "#ffffff" } })
      .then((q) => { setUrl(u); setQr(q); })
      .catch(() => { setUrl(u); setQr(null); });
  }, [ruta]);
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-borde p-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- QR generado en el navegador */}
      {qr && <img src={qr} alt="QR del staff para entrar al Field Record" width={140} height={140} className="rounded bg-white" />}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-sm"><b>QR del staff.</b> <span className="text-suave">Escanéalo con el celular o la tableta y entra directo a elegir estación. Sirve solo hoy; si cambias la clave o apagas el Field Record, deja de funcionar. No lo publiques en redes.</span></p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-sec" disabled={!url}
            onClick={() => navigator.clipboard.writeText(url).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2000); })}>
            {copiado ? "✓ Enlace copiado" : "Copiar enlace"}
          </button>
          {qr && <a href={qr} download="qr-staff-field-record.png" className="btn btn-sec">Descargar QR</a>}
        </div>
      </div>
    </div>
  );
}
