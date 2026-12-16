import { describe, expect, it } from "vitest";
import { asuntoAviso, htmlAviso, tipoAvisoPara, type DatosAviso } from "./correoAvisoHtml";

const combine = { nombre: "Combine Querétaro 2027", ciudad: "Querétaro", sede: "Estadio Olímpico", fecha: "2027-02-14", hora_inicio: "08:00:00", cierra: "2027-02-07", cupo: 80 };

describe("aviso de nuevo Combine", () => {
  it("elige la versión según si ya vivió un Combine", () => {
    const base = { activo: true, aceptaAvisos: true, yaInscrito: false };
    expect(tipoAvisoPara({ ...base, evaluacionesPublicadas: 2 })).toBe("repite");
    expect(tipoAvisoPara({ ...base, evaluacionesPublicadas: 0 })).toBe("primero");
    expect(tipoAvisoPara({ ...base, evaluacionesPublicadas: 0, yaInscrito: true })).toBeNull();
    expect(tipoAvisoPara({ ...base, evaluacionesPublicadas: 1, aceptaAvisos: false })).toBeNull();
    expect(tipoAvisoPara({ ...base, evaluacionesPublicadas: 1, activo: false })).toBeNull();
  });
  it("arma asunto y contenido de cada versión", () => {
    const d: DatosAviso = { tipo: "repite", nombre: "Diego <b>Pérez", combine, monto: 1600, descuento: false, mejor: { puntuacion: 63.26, estrellas: 3, combine: "QRO 2026" } };
    expect(asuntoAviso(d)).toContain("Mejora tus marcas");
    const h = htmlAviso(d, "https://40yrd.mx");
    expect(h).toContain("63.3");
    expect(h).toContain("INSCRIBIRME");
    expect(h).not.toContain("<b>Pérez");
    const p = htmlAviso({ ...d, tipo: "primero", mejor: null }, "https://40yrd.mx");
    expect(asuntoAviso({ ...d, tipo: "primero" })).toContain("Aparta tu lugar");
    expect(p).toContain("INSCRIBIRME");
    expect(p).toContain("YA HAY UN COMBINE EN QUERÉTARO");
    expect(h).toContain("Efectivo en OXXO");
    expect(p).toContain("$1,600");
    expect(p).not.toContain("Cupo limitado");
  });
});
