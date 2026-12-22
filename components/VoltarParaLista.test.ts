import { describe, expect, it } from "vitest";
import { hrefDaLista } from "./VoltarParaLista";

describe("hrefDaLista (US-O42)", () => {
  it("preserva os filtros vindos da lista", () => {
    const ref = new URLSearchParams("ref=" + encodeURIComponent("bairro=Tijuca&idade=4")).get("ref");
    expect(hrefDaLista(ref)).toBe("/?bairro=Tijuca&idade=4");
  });

  it("volta para a home sem filtro quando não há ref", () => {
    expect(hrefDaLista(null)).toBe("/");
    expect(hrefDaLista("")).toBe("/");
  });
});
