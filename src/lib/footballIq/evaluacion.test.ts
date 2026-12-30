import { describe, expect, test, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { abrir, armar, calificar, firmar, pregunta, resumir } from "./evaluacion.server";

describe("evaluación de Football IQ en el servidor", () => {
  test("arma 15 preguntas según el reparto, sin repetir", () => {
    for (const n of ["Infantil", "Juvenil"] as const) {
      const qs = armar("QB", n, [])!;
      expect(qs).toHaveLength(15);
      expect(new Set(qs.map((q) => q.id)).size).toBe(15);
    }
  });
  test("califica con el reloj del servidor: fuera de tiempo no cuenta", () => {
    const [q] = armar("QB", "Juvenil", [])!;
    const buena = pregunta("QB", "Juvenil", q.id)!;
    const ok = buena.opciones[buena.correcta];
    expect(calificar("QB", "Juvenil", { ...q, m: 1000 }, ok, 1000 + 5000).q.ok).toBe(true);
    expect(calificar("QB", "Juvenil", { ...q, m: 1000 }, ok, 1000 + 18000).q.ok).toBe(false); // 15 s + 2 de gracia
    expect(calificar("QB", "Juvenil", { ...q, m: 1000 }, "otra", 2000).q.ok).toBe(false);
  });
  test("Score: 15 de 15 al instante = puntos completos del nivel; 12 acredita, 11 no", () => {
    const todas = (n: number) => Array.from({ length: 15 }, (_, i) => ({ id: armar("QB", "Infantil", [])![0].id, opciones: [], ok: i < n, s: 0 }));
    expect(resumir("QB", "Infantil", todas(15)).puntos).toBe(20);
    expect(resumir("QB", "Infantil", todas(12)).acredito).toBe(true);
    expect(resumir("QB", "Infantil", todas(11)).acredito).toBe(false);
  });
  test("un intento firmado no se puede alterar", () => {
    const t = firmar({ p: "QB", n: "Infantil", q: [{ id: "INF-01", opciones: ["a"] }] });
    expect(abrir(t)?.q[0].id).toBe("INF-01");
    const [a, f] = t.split(".");
    const otro = Buffer.from(JSON.stringify({ p: "QB", n: "Infantil", q: [{ id: "INF-01", opciones: ["a"], ok: true }] })).toString("base64url");
    expect(abrir(`${otro}.${f}`)).toBeNull();
    expect(abrir(`${a}.x${f.slice(1)}`)).toBeNull();
  });
});
