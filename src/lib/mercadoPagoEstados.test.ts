import { describe, expect, it } from "vitest";
import { diasHastaCierre, diasVigenciaPago, estadoDeOrden } from "./mercadoPagoEstados";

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
  it("el pago aparta el lugar máximo 3 días, sin pasar del cierre ni alargar un apartado", () => {
    const ahora = new Date("2026-12-15T10:00:00-06:00").getTime();
    expect(diasVigenciaPago("2026-12-30", null, ahora)).toBe(3);
    expect(diasVigenciaPago("2026-12-16", null, ahora)).toBe(2);
    expect(diasVigenciaPago("2026-12-30", "2026-12-16T08:00:00-06:00", ahora)).toBe(1);
    expect(diasVigenciaPago("2026-12-30", "2026-12-01T08:00:00-06:00", ahora)).toBe(3);
  });
});
