import { describe, expect, it } from "vitest";
import { normalizarHighlights } from "./highlights";

describe("normalizarHighlights", () => {
  it("vacío = sin link", () => expect(normalizarHighlights("  ")).toEqual({ url: null }));
  it("acepta los sitios permitidos", () => {
    expect(normalizarHighlights("https://www.hudl.com/video/3/123")).toEqual({ url: "https://www.hudl.com/video/3/123" });
    expect(normalizarHighlights("https://drive.google.com/file/d/x/view")).toEqual({ url: "https://drive.google.com/file/d/x/view" });
    expect(normalizarHighlights("https://m.youtube.com/watch?v=1")).toEqual({ url: "https://m.youtube.com/watch?v=1" });
  });
  it("rechaza otros sitios", () => {
    expect("error" in normalizarHighlights("https://misitio.mx/videos")).toBe(true);
    expect("error" in normalizarHighlights("https://youtube.com.malo.com/x")).toBe(true);
    expect("error" in normalizarHighlights("https://docs.google.com/x")).toBe(true);
  });
  it("agrega https si falta", () => expect(normalizarHighlights("youtu.be/abc")).toEqual({ url: "https://youtu.be/abc" }));
  it("rechaza http, javascript y basura", () => {
    expect("error" in normalizarHighlights("http://youtube.com/x")).toBe(true);
    expect("error" in normalizarHighlights("javascript:alert(1)")).toBe(true);
    expect("error" in normalizarHighlights("hola mundo")).toBe(true);
    expect("error" in normalizarHighlights("https://localhost/x")).toBe(true);
  });
});
