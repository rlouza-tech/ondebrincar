import { describe, expect, it } from "vitest";
import robots from "./robots";

const { rules, sitemap } = robots();
const regras = Array.isArray(rules) ? rules : [rules];
const bloqueados = regras
  .filter((regra) => regra.disallow === "/")
  .flatMap((regra) => regra.userAgent ?? []);

describe("robots", () => {
  it("bloqueia os crawlers que consomem CPU (US-O43 e US-O44)", () => {
    expect(bloqueados).toEqual([
      "GPTBot",
      "meta-externalagent",
      "meta-webindexer",
      "MJ12bot",
    ]);
  });

  it("não bloqueia a pré-visualização de links nem a busca da OpenAI", () => {
    expect(bloqueados).not.toContain("facebookexternalhit");
    expect(bloqueados).not.toContain("OAI-SearchBot");
    expect(bloqueados).not.toContain("*");
  });

  it("mantém o restante liberado e o sitemap", () => {
    expect(regras).toContainEqual({ userAgent: "*", allow: "/" });
    expect(sitemap).toBe("https://ondebrincar.com.br/sitemap.xml");
  });
});
