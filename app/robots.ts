import type { MetadataRoute } from "next";

// Crawlers de treino de IA e de índice de SEO: consomem CPU na Vercel e não
// trazem visita. OAI-SearchBot, meta-webindexer e facebookexternalhit seguem
// liberados pela regra "*".
const CRAWLERS_BLOQUEADOS = ["GPTBot", "meta-externalagent", "MJ12bot"];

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
