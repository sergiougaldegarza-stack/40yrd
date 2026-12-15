import { describe, expect, it } from "vitest";
import { diasHastaCierre, estadoDeOrden } from "./mercadoPagoEstados";

describe("Mercado Pago · Orders", () => {
  it("traduce estados de la order", () => {
    expect(estadoDeOrden("processed")).toBe("approved");
    expect(estadoDeOrden("action_required")).toBe("pending");
    expect(estadoDeOrden("created")).toBe("pending");
    expect(estadoDeOrden("failed")).toBe("rejected");
    expect(estadoDeOrden("expired")).toBe("cancelado");
    expect(estadoDeOrden("refunded")).toBe("refunded");
  });
  it("vigencia hasta el cierre (mínimo 1 día)", () => {
    const ahora = new Date("2026-12-15T10:00:00-06:00").getTime();
    expect(diasHastaCierre("2026-12-18", ahora)).toBe(4);
    expect(diasHastaCierre("2026-12-15", ahora)).toBe(1);
    expect(diasHastaCierre("2026-12-10", ahora)).toBe(1);
  });
});
