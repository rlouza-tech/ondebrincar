import { mockAtracoes } from "@/lib/mock-atracoes";
import { sanityClient, hasSanityConfig } from "@/lib/sanity/client";
import {
  atracaoBySlug,
  atracoesAtivas,
  atracoesPorBairro,
  slugsAtivos,
  todosSlugs,
} from "@/lib/sanity/queries";
import type { Atracao, IndoorOutdoor, PrecoTipo, SanityAtracaoDocument } from "@/lib/sanity/types";

export type { Atracao };

/** Normaliza categoria do catálogo (mock legível ou slug Sanity) para slug do schema. */
export function normalizeCategoriaSlug(categoria: string): string {
  const normalized = categoria.toLowerCase().trim();
  if (normalized === "teatro" || normalized.includes("teatro")) {
    return "teatro";
  }
  if (normalized === "parque" || normalized.includes("parque")) {
    return "parque";
  }
  if (normalized === "museu" || normalized.includes("museu")) {
    return "museu";
  }
  if (
    normalized === "atividade-extra" ||
    normalized.includes("atividade")
  ) {
    return "atividade-extra";
  }
  if (normalized === "evento" || normalized.includes("evento")) {
    return "evento";
  }
  return normalized;
}

function precoLabelFromCents(preco?: number | null): string | undefined {
  if (preco === undefined || preco === null || preco === 0) {
    return undefined;
  }

  return (preco / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}

function mapSanityAtracao(document: SanityAtracaoDocument): Atracao {
  const atracao: Atracao = {
    slug: document.slug.current,
    titulo: document.nome,
    categoria: document.categoria,
    idadeMin: document.idade_recomendada_min ?? null,
    idadeMax: document.idade_recomendada_max ?? null,
    bairro: document.bairro,
    endereco: document.endereco,
    local: document.local,
    precoTipo: document.preco === 0 ? "gratuito" : "pago",
    precoLabel: precoLabelFromCents(document.preco),
    precoAPartir: document.preco_a_partir ?? false,
    indoorOutdoor: document.indoor_outdoor,
    tipoProgramacao: document.tipo_programacao ?? "permanente",
    programacaoTexto:
      document.programacao_texto ?? "Consulte programação no link oficial",
    descricaoCurta: document.mini_review || document.descricao,
    imagemUrl: document.foto?.asset?.url || "/placeholder-atracao.svg",
    linkExterno: document.link_compra || "",
    origem: document.origem,
  };

  if (document.proxima_data) {
    atracao.proximaData = document.proxima_data;
  }

  return atracao;
}

export { mapSanityAtracao };

/**
 * Pré-dimensiona uma URL de imagem via Sanity Image API (?w=...&auto=format),
 * evitando que a Vercel baixe o asset original e gere cada variante do zero
 * (US-O24). URLs locais (ex.: placeholder) são retornadas sem alteração.
 */
export function sanityImageUrl(url: string, width: number): string {
  if (!url || url.startsWith("/")) {
    return url;
  }
  return `${url}?w=${width}&auto=format`;
}

async function fetchSanityAtracoes(): Promise<Atracao[]> {
  if (!hasSanityConfig()) {
    return [];
  }

  try {
    const hoje = new Date().toISOString().slice(0, 10);
    const documents = await sanityClient.fetch<SanityAtracaoDocument[]>(
      atracoesAtivas,
      { hoje },
      { next: { revalidate: 60 } },
    );
    return documents.map(mapSanityAtracao);
  } catch {
    return [];
  }
}

export async function getAllAtracoes(): Promise<Atracao[]> {
  const sanityAtracoes = await fetchSanityAtracoes();
  return sanityAtracoes.length > 0 ? sanityAtracoes : mockAtracoes;
}

export async function getAtracaoBySlug(slug: string): Promise<Atracao | undefined> {
  if (hasSanityConfig()) {
    try {
      const document = await sanityClient.fetch<SanityAtracaoDocument | null>(
        atracaoBySlug,
        { slug },
        { next: { revalidate: 3600 } },
      );

      if (document) {
        return mapSanityAtracao(document);
      }
    } catch {
      // Fallback abaixo mantém a navegação funcionando sem Sanity configurado.
    }
  }

  return mockAtracoes.find((atracao) => atracao.slug === slug);
}

export async function getAtracaoSlugs(): Promise<string[]> {
  if (hasSanityConfig()) {
    try {
      const slugs = await sanityClient.fetch<{ slug: string }[]>(
        todosSlugs,
        {},
        { next: { revalidate: 3600 } },
      );

      if (slugs.length > 0) {
        return slugs.map((item) => item.slug);
      }
    } catch {
      // Fallback abaixo.
    }
  }

  return mockAtracoes.map((atracao) => atracao.slug);
}

/** Slugs apenas das atrações publicadas e com status=operando — usado pelo sitemap.xml */
export async function getAtracaoSlugsAtivos(): Promise<string[]> {
  if (hasSanityConfig()) {
    try {
      const slugs = await sanityClient.fetch<{ slug: string }[]>(
        slugsAtivos,
        {},
        { next: { revalidate: 3600 } },
      );

      if (slugs.length > 0) {
        return slugs.map((item) => item.slug);
      }
    } catch {
      // Fallback abaixo.
    }
  }

  return mockAtracoes.map((atracao) => atracao.slug);
}

export async function getAtracoesPorBairro(bairro: string): Promise<Atracao[]> {
  if (hasSanityConfig()) {
    try {
      const documents = await sanityClient.fetch<SanityAtracaoDocument[]>(
        atracoesPorBairro,
        { bairro },
        { next: { revalidate: 60 } },
      );

      if (documents.length > 0) {
        return documents.map(mapSanityAtracao);
      }
    } catch {
      // Fallback abaixo.
    }
  }

  return filtrarAtracoes(mockAtracoes, { bairros: [bairro] });
}

export function formatFaixaEtaria(
  idadeMin: number | null,
  idadeMax: number | null,
): string {
  if (idadeMin === null || idadeMax === null) {
    return "A confirmar";
  }
  if (idadeMin === 0) {
    return `Até ${idadeMax} anos`;
  }
  if (idadeMin === idadeMax) {
    return `${idadeMin} anos`;
  }
  return `de ${idadeMin} a ${idadeMax} anos`;
}

export function formatPreco(atracao: Atracao): string {
  if (atracao.precoTipo === "gratuito") {
    return "Gratuito";
  }
  if (!atracao.precoLabel) {
    return "Pago";
  }
  return atracao.precoAPartir ? `A partir de ${atracao.precoLabel}` : atracao.precoLabel;
}

/** US-I55 — opções de categoria que têm ao menos 1 atração no catálogo publicado.
 * Fonte única do menu lateral (US-I44) e do dropdown "Tipo": ignora de propósito
 * os outros filtros ativos (bairro/idade/data/preço) e compara pelo mesmo
 * normalizeCategoriaSlug que filtrarAtracoes usa, pra lista e listagem concordarem. */
export function categoriasComAtracao<T extends { value: string }>(
  atracoes: ReadonlyArray<Pick<Atracao, "categoria">>,
  opcoes: readonly T[],
): T[] {
  const presentes = new Set(
    atracoes.map((atracao) => normalizeCategoriaSlug(atracao.categoria)),
  );
  return opcoes.filter((opcao) => presentes.has(normalizeCategoriaSlug(opcao.value)));
}

export interface FiltroBusca {
  bairros?: string[];
  idade?: number;
  categoria?: string;
  preco?: PrecoTipo;
  indoorOutdoor?: IndoorOutdoor;
  data?: string;
}

/**
 * Janela do filtro "fim de semana" a partir de hoje (US-I59).
 * Ancora na sexta desta semana (offset 0) ou da semana +offset e não começa
 * antes de hoje: sex–dom (seg–sex), sáb–dom (sábado), só o domingo (domingo).
 */
export function getProximoFimDeSemana(offset = 0): { inicio: Date; fim: Date } {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dow = hoje.getDay(); // 0=dom .. 6=sáb
  const mondayIndex = (dow + 6) % 7; // seg=0 ... dom=6
  const diasAteSexta = 4 - mondayIndex; // negativo quando a sexta já passou
  const sexta = new Date(hoje);
  sexta.setDate(hoje.getDate() + diasAteSexta + offset * 7);
  const domingo = new Date(sexta);
  domingo.setDate(sexta.getDate() + 2);
  domingo.setHours(23, 59, 59, 999);
  const inicio = new Date(Math.max(hoje.getTime(), sexta.getTime()));
  return { inicio, fim: domingo };
}

import { FILTER_PARAM_KEYS } from "@/lib/filter-options";

function parseIdadeFromParam(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
}

function parsePrecoFromParam(value: string | null): PrecoTipo | undefined {
  if (value === "gratuito" || value === "pago") {
    return value;
  }
  return undefined;
}

function parseAmbienteFromParam(value: string | null): IndoorOutdoor | undefined {
  if (value === "indoor" || value === "outdoor" || value === "ambos") {
    return value;
  }
  return undefined;
}

export function filtrosFromSearchParams(params: URLSearchParams): FiltroBusca {
  return {
    bairros: params.getAll("bairro").filter(Boolean),
    idade: parseIdadeFromParam(params.get("idade")),
    categoria: params.get("categoria") ?? undefined,
    preco: parsePrecoFromParam(params.get("preco")),
    indoorOutdoor: parseAmbienteFromParam(params.get("ambiente")),
    data: params.get("data") ?? undefined,
  };
}

export function countActiveFilters(params: URLSearchParams): number {
  return FILTER_PARAM_KEYS.filter((key) => params.get(key)).length;
}

export function filtrarAtracoes(
  atracoes: Atracao[],
  filtros: FiltroBusca,
): Atracao[] {
  return atracoes.filter((atracao) => {
    if (filtros.bairros && filtros.bairros.length > 0) {
      const bairroNorm = atracao.bairro.toLowerCase();
      const match = filtros.bairros.some(
        (b) => b.trim().toLowerCase() === bairroNorm,
      );
      if (!match) {
        return false;
      }
    }

    if (filtros.idade !== undefined && !Number.isNaN(filtros.idade)) {
      if (atracao.idadeMin === null || atracao.idadeMax === null) {
        return false;
      }
      if (filtros.idade < atracao.idadeMin || atracao.idadeMax < filtros.idade) {
        return false;
      }
    }

    if (filtros.categoria) {
      const filtroSlug = normalizeCategoriaSlug(filtros.categoria);
      if (normalizeCategoriaSlug(atracao.categoria) !== filtroSlug) {
        return false;
      }
    }

    if (filtros.preco && atracao.precoTipo !== filtros.preco) {
      return false;
    }

    if (filtros.indoorOutdoor && atracao.indoorOutdoor !== filtros.indoorOutdoor) {
      return false;
    }

    if (filtros.data) {
      const offset = filtros.data === "proximo-fim-de-semana" ? 1 : 0;
      const { inicio, fim } = getProximoFimDeSemana(offset);
      if (atracao.proximaData) {
        const dataAtracao = new Date(`${atracao.proximaData}T12:00:00`);
        if (dataAtracao < inicio || dataAtracao > fim) {
          return false;
        }
      }
      // sem proximaData → permanente, sempre inclui
    }

    return true;
  });
}
