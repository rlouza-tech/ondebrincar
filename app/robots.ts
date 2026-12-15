import type { MetadataRoute } from "next";

// Crawlers de IA e de índice de SEO que consomem CPU na Vercel sem retorno que
// justifique. OAI-SearchBot segue liberado pela regra "*", assim como
// facebookexternalhit, que monta a pré-visualização de links e não pode ser
// bloqueado.
const CRAWLERS_BLOQUEADOS = [
  "GPTBot",
  "meta-externalagent",
  "meta-webindexer",
  "MJ12bot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
      },
      {
        userAgent: CRAWLERS_BLOQUEADOS,
        disallow: "/",
      },
    ],
    sitemap: "https://ondebrincar.com.br/sitemap.xml",
  };
}
