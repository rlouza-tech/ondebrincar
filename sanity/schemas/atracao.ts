import { defineField, defineType } from "sanity";
import { AbstainReasonsInput } from "../components/AbstainReasonsInput";
import { prepareAtracaoPreview } from "./atracaoPreview";
import { avisoIdadeDerivadaLivre } from "./avisoIdadeDerivada";
import { obrigatorioSalvoDescarte } from "./validacaoDescarte";

const categoriaOptions = [
  { title: "Teatro infantil", value: "teatro" },
  { title: "Show", value: "show" },
  { title: "Parque", value: "parque" },
  { title: "Museu", value: "museu" },
  { title: "Pracinha", value: "pracinha" },
  { title: "Atividade extra", value: "atividade-extra" },
  { title: "Evento", value: "evento" },
  { title: "Praia", value: "praia" },
  { title: "Colônia de Férias", value: "colonia-de-ferias" },
  { title: "Futebol", value: "futebol" },
  { title: "Restaurante", value: "restaurante" },
  { title: "Festa Junina", value: "festa-junina" },
  { title: "Natal", value: "natal" },
  { title: "Halloween", value: "halloween" },
  { title: "Dança", value: "danca" },
  { title: "Esportes", value: "esportes" },
];

const bairroExamples = "Ex.: Tijuca, Leblon, Centro, São Cristóvão";

export const atracao = defineType({
  name: "atracao",
  title: "Atração",
  type: "document",
  description:
    "Atração infantil editorial gerenciada no Sanity. Espelha o núcleo de 15 campos do data-model para o MVP.",
  fieldsets: [
    {
      name: "auditoria",
      title: "Auditoria da pipeline de Agentes (QA + Direção de Arte)",
      description:
        "Dados brutos gerados pela pipeline de Agentes — só a pipeline escreve aqui. Read-only no Studio (US-A27).",
      options: { collapsible: true, collapsed: true },
    },
  ],
  fields: [
    defineField({
      name: "nome",
      title: "Nome",
      type: "string",
      description: "Título visível da atração. Ex.: Chapeuzinho Vermelho — Versão Musical.",
      validation: (Rule) => Rule.required().min(3).max(120),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      description:
        "Identificador URL-friendly, único e estável. Ex.: chapeuzinho-vermelho-leblon.",
      options: { source: "nome", maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "categoria",
      title: "Categoria",
      type: "string",
      description:
        "Categoria editorial da atração. Futuramente pode virar referência para o schema Categoria.",
      options: { list: categoriaOptions, layout: "radio" },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "idade_min",
      title: "Classificação etária mínima (oficial)",
      type: "number",
      description:
        "Idade mínima da classificação indicativa legal ou recomendação de público explícita na fonte. Campo interno/curatorial (Studio) — não é usado no filtro público, ver idade_recomendada_min. Sem inferência por contexto: deixe vazio quando a fonte não classificar (US-S77).",
      validation: (Rule) => Rule.integer().min(0).max(18),
    }),
    defineField({
      name: "idade_max",
      title: "Classificação etária máxima (oficial)",
      type: "number",
      description:
        "Idade máxima da classificação indicativa legal ou recomendação de público explícita na fonte. Campo interno/curatorial (Studio) — não é usado no filtro público, ver idade_recomendada_max. Sem inferência por contexto: deixe vazio quando a fonte não classificar (US-S77).",
      validation: (Rule) =>
        Rule.integer()
          .min(0)
          .max(18)
          .custom((idadeMax, context) => {
            const parent = context.parent as { idade_min?: number } | undefined;
            if (typeof idadeMax !== "number" || typeof parent?.idade_min !== "number") {
              return true;
            }
            return idadeMax >= parent.idade_min
              ? true
              : "Idade máxima deve ser maior ou igual à idade mínima.";
          }),
    }),
    defineField({
      name: "idade_recomendada_min",
      title: "Idade recomendada mínima",
      type: "number",
      description:
        "Idade mínima recomendada pro filtro público de idade. Vem da classificação oficial (idade_min) quando explícita na fonte, ou de inferência por contexto (curadoria) quando a fonte não classifica. Vazio = \"A confirmar\" no site (US-S77).",
      validation: (Rule) => [
        Rule.integer().min(0).max(18),
        Rule.custom(avisoIdadeDerivadaLivre).warning(),
      ],
    }),
    defineField({
      name: "idade_recomendada_max",
      title: "Idade recomendada máxima",
      type: "number",
      description:
        "Idade máxima recomendada pro filtro público de idade. Vem da classificação oficial (idade_max) quando explícita na fonte, ou de inferência por contexto (curadoria) quando a fonte não classifica. Vazio = \"A confirmar\" no site (US-S77).",
      validation: (Rule) => [
        Rule.integer()
          .min(0)
          .max(18)
          .custom((idadeRecomendadaMax, context) => {
            const parent = context.parent as { idade_recomendada_min?: number } | undefined;
            if (
              typeof idadeRecomendadaMax !== "number" ||
              typeof parent?.idade_recomendada_min !== "number"
            ) {
              return true;
            }
            return idadeRecomendadaMax >= parent.idade_recomendada_min
              ? true
              : "Idade recomendada máxima deve ser maior ou igual à idade recomendada mínima.";
          }),
        Rule.custom(avisoIdadeDerivadaLivre).warning(),
      ],
    }),
    defineField({
      name: "idade_origem",
      title: "Origem da idade recomendada",
      type: "string",
      readOnly: true,
      options: {
        list: [
          { title: "Fonte (lida do texto da fonte)", value: "fonte" },
          { title: "Derivado de Livre (0 a 18, US-A102)", value: "derivado_livre" },
        ],
      },
      description:
        "De onde veio a idade recomendada quando a pipeline criou a ficha: 'fonte' (lida do texto) ou 'derivado_livre' (classificação Livre convertida em 0 a 18). Só a pipeline escreve, uma vez, na criação. Vazio nas fichas anteriores à US-A126. Para saber se a idade foi ajustada à mão, compare a idade recomendada atual com o valor original do Extrator (campos abaixo) (US-A126).",
    }),
    defineField({
      name: "idade_valor_extrator_min",
      title: "Idade mínima gravada pelo Extrator",
      type: "number",
      readOnly: true,
      description:
        "Valor original de idade_recomendada_min no momento da criação da ficha. Registra o que o Extrator gravou, antes de qualquer ajuste no Studio. Só a pipeline escreve, uma vez (US-A126).",
    }),
    defineField({
      name: "idade_valor_extrator_max",
      title: "Idade máxima gravada pelo Extrator",
      type: "number",
      readOnly: true,
      description:
        "Valor original de idade_recomendada_max no momento da criação da ficha. Registra o que o Extrator gravou, antes de qualquer ajuste no Studio. Só a pipeline escreve, uma vez (US-A126).",
    }),
    defineField({
      name: "duracao_min",
      title: "Duração (min)",
      type: "number",
      description: "Duração aproximada em minutos. Ex.: 60.",
      validation: (Rule) => Rule.integer().min(0).max(990),
    }),
    defineField({
      name: "preco",
      title: "Preço (centavos)",
      type: "number",
      description:
        "Preço em centavos para evitar float. R$ 40,00 = 4000; 0 = gratuito; vazio = não informado.",
      validation: (Rule) => Rule.integer().min(0),
    }),
    defineField({
      name: "preco_a_partir",
      title: "Preço 'A partir de'",
      type: "boolean",
      description:
        "Marcar quando há múltiplas faixas de preço (lotes, early bird, meia/inteira). Exibe 'A partir de R$X' no site.",
      initialValue: false,
    }),
    defineField({
      name: "link_compra",
      title: "Link de compra",
      type: "url",
      description: "Link de ingresso ou site oficial do local. Ex.: sympla.com/evento ou rio.rj.gov.br/parque. Deixar vazio se não houver.",
      validation: (Rule) => Rule.uri({ scheme: ["http", "https"] }),
    }),
    defineField({
      name: "origem",
      title: "Origem",
      type: "string",
      description: "Origem do link de compra. Ex.: sympla, eventim, clubinho, raindrop, uhuu, ecovilla ou outro.",
      options: {
        list: [
          { title: "Sympla", value: "sympla" },
          { title: "Eventim", value: "eventim" },
          { title: "Clubinho de Ofertas", value: "clubinho" },
          { title: "Raindrop", value: "raindrop" },
          { title: "Uhuu", value: "uhuu" },
          { title: "EcoVilla", value: "ecovilla" },
          { title: "Outro", value: "outro" },
        ],
        layout: "radio",
      },
      validation: (Rule) =>
        Rule.custom((origem, context) => {
          const parent = context.parent as { status?: string; link_compra?: string } | undefined;
          if (parent?.status === "operando" && parent.link_compra && !origem) {
            return "Origem é recomendada quando há link de compra.";
          }
          return true;
        }),
    }),
    defineField({
      name: "bairro",
      title: "Bairro",
      type: "string",
      description: `Bairro da atração. ${bairroExamples}. Futuramente pode virar referência para o schema Bairro.`,
      validation: (Rule) => Rule.min(2).max(80).custom(obrigatorioSalvoDescarte),
    }),
    defineField({
      name: "endereco",
      title: "Endereço",
      type: "string",
      description:
        "Endereço completo. Ex.: Rua Marquês de São Vicente, 52 — Gávea. Usado para gerar link do Google Maps na ficha.",
      validation: (Rule) => Rule.max(200),
    }),
    defineField({
      name: "local",
      title: "Local",
      type: "string",
      description:
        "Nome do estabelecimento/venue quando o endereço completo não está disponível (ex.: Shopping Nova Iguaçu). Não é endereço — usado como complemento ou fallback de exibição (US-S76).",
      validation: (Rule) => Rule.max(200),
    }),
    defineField({
      name: "indoor_outdoor",
      title: "Indoor / outdoor",
      type: "string",
      description: "Ambiente principal da atração.",
      options: {
        list: [
          { title: "Indoor", value: "indoor" },
          { title: "Outdoor", value: "outdoor" },
          { title: "Ambos", value: "ambos" },
        ],
        layout: "radio",
      },
      validation: (Rule) => Rule.custom(obrigatorioSalvoDescarte),
    }),
    defineField({
      name: "status",
      title: "Status",
      type: "string",
      description: "Estado editorial/publicável da atração.",
      options: {
        list: [
          { title: "Operando", value: "operando" },
          { title: "Encerrada", value: "encerrada" },
          { title: "Cancelada", value: "cancelada" },
          { title: "Em obras", value: "em_obras" },
          { title: "Esgotada", value: "esgotada" },
          { title: "⛔ Rejeitada (fora de escopo)", value: "rejeitado" },
          { title: "🔁 Duplicada", value: "duplicada" },
        ],
        layout: "radio",
      },
      initialValue: "operando",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "canonical_id",
      title: "ID canônico (duplicata)",
      type: "string",
      description:
        "Slug da ficha canônica que substitui esta. Preenchido só quando status='duplicada' (US-A8). Campo novo — fichas existentes ficam vazias até serem processadas.",
      validation: (Rule) => Rule.max(96),
    }),
    defineField({
      name: "tipo_programacao",
      title: "Tipo de programação",
      type: "string",
      options: {
        list: [
          { title: "Evento pontual (datas específicas)", value: "evento_pontual" },
          { title: "Evento recorrente (semanal/mensal)", value: "evento_recorrente" },
          { title: "Atração permanente", value: "permanente" },
        ],
        layout: "radio",
      },
      description: "Como o usuário deve entender a frequência da atração.",
      initialValue: "permanente",
      validation: (Rule) => Rule.custom(obrigatorioSalvoDescarte),
    }),
    defineField({
      name: "programacao_texto",
      title: "Programação (texto)",
      type: "string",
      description:
        "Frase humano-legível. Ex.: 'Sábados e domingos 16h e 18h', 'Diariamente 9h-18h', 'Em cartaz até 30/jun'. Max 200 chars.",
      validation: (Rule) => Rule.min(5).max(200).custom(obrigatorioSalvoDescarte),
    }),
    defineField({
      name: "proxima_data",
      title: "Próxima data",
      type: "date",
      description:
        "Data da próxima sessão. Só preenchido se tipo = evento_pontual com data definida e ainda não passada.",
    }),
    defineField({
      name: "data_fim",
      title: "Data de encerramento (eventos multi-dia)",
      type: "date",
      description:
        "Último dia de eventos com programação contínua em vários dias seguidos (ex.: colônia de férias de 6 a 10/jul). Opcional — quando ausente, o sistema usa só proxima_data (US-S37).",
    }),
    defineField({
      name: "datas_lidas_em",
      title: "Datas lidas pelo Guardião em",
      type: "datetime",
      readOnly: true,
      description:
        "Rascunho automático: confira as datas na fonte antes de publicar. Vazio quando as datas nunca vieram do Guardião (US-A159).",
      // Só aparece quando o Guardião preencheu.
      hidden: ({ document }) => !document?.datas_lidas_em,
    }),
    defineField({
      name: "descricao",
      title: "Descrição",
      type: "text",
      description: "Descrição objetiva, vinda do produtor/scraping. Até cerca de 1000 caracteres.",
      rows: 5,
      validation: (Rule) => Rule.min(20).max(1000).custom(obrigatorioSalvoDescarte),
    }),
    defineField({
      name: "mini_review",
      title: "Mini review",
      type: "text",
      description:
        "Comentário autoral curto do Onde Brincar, com ressalvas francas. Até cerca de 500 caracteres.",
      rows: 4,
      validation: (Rule) => Rule.max(500),
    }),
    defineField({
      name: "foto",
      title: "Foto",
      type: "image",
      description:
        "Imagem principal da atração via Sanity Asset Pipeline, com hotspot. Opcional: drafts sem foto usam placeholder local /placeholder-atracao.svg no site público.",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "alt",
          title: "Texto alternativo",
          type: "string",
          description: "Descrição objetiva da imagem para acessibilidade.",
          validation: (Rule) => Rule.required().min(5).max(160),
        }),
      ],
    }),
    defineField({
      name: "review_status",
      title: "Status de revisão",
      type: "string",
      options: {
        list: [
          { title: "Aprovado automaticamente", value: "auto_ok" },
          { title: "Precisa revisão humana", value: "needs_human" },
          { title: "Revisado e aprovado", value: "human_approved" },
        ],
        layout: "radio",
      },
      initialValue: "needs_human",
      description:
        "Status do fluxo editorial. Drafts criados pela pipeline IA começam como 'auto_ok' ou 'needs_human'. Curador revisa e marca 'human_approved' antes de publicar.",
    }),
    defineField({
      name: "has_conteudo_sensivel",
      title: "Conteúdo sensível",
      type: "boolean",
      readOnly: true,
      hidden: true,
      initialValue: false,
      description:
        "Flag queryável: true quando o quality-gate marcou motivo de conteúdo sensível. Usada pelo preview, badge e lista do Studio (US-S75). Só a pipeline escreve.",
    }),
    defineField({
      name: "abstain_reasons",
      title: "Motivos do quality-gate",
      type: "array",
      readOnly: true,
      description:
        "Motivos que levaram o quality-gate a marcar needs_human. Cada item tem categoria própria (conteúdo sensível vs qualidade geral). Motivos sensíveis aparecem destacados — não aprovar sem corrigir o texto (US-S75).",
      hidden: ({ parent }) =>
        !Array.isArray((parent as { abstain_reasons?: unknown[] } | undefined)?.abstain_reasons) ||
        ((parent as { abstain_reasons?: unknown[] }).abstain_reasons?.length ?? 0) === 0,
      // Sanity infere array de primitivos neste defineField; o of: object abaixo é o runtime real.
      components: { input: AbstainReasonsInput as never },
      of: [
        {
          type: "object",
          name: "abstainReason",
          title: "Motivo",
          fields: [
            defineField({
              name: "code",
              title: "Motivo",
              type: "string",
              readOnly: true,
            }),
            defineField({
              name: "category",
              title: "Categoria",
              type: "string",
              readOnly: true,
              options: {
                list: [
                  { title: "Conteúdo sensível", value: "conteudo_sensivel" },
                  { title: "Qualidade geral", value: "qualidade_geral" },
                ],
              },
            }),
          ],
          preview: {
            select: { code: "code", category: "category" },
            prepare({ code, category }: { code?: string; category?: string }) {
              return {
                title: code,
                subtitle:
                  category === "conteudo_sensivel"
                    ? "⚠ Conteúdo sensível"
                    : "Qualidade geral",
              };
            },
          },
        },
      ],
    }),
    defineField({
      name: "ai_generated",
      title: "Texto gerado por IA",
      type: "boolean",
      initialValue: false,
      description:
        "true quando descricao e mini_review foram adaptados com sucesso pela pipeline IA (US-S4.5).",
    }),
    defineField({
      name: "ai_model",
      title: "Modelo de IA",
      type: "string",
      description:
        "Identificador do modelo usado na adaptação de voz (ex.: gemini-flash-2.5). Preencher apenas quando ai_generated=true.",
      hidden: ({ document }) => document?.ai_generated !== true,
    }),
    defineField({
      name: "pipeline_failed",
      title: "Falha na pipeline IA",
      type: "boolean",
      initialValue: false,
      description:
        "true quando a chamada ao Gemini falhou e a ficha foi importada sem adaptação de voz (placeholder editorial).",
    }),
    defineField({
      name: "tag_sanity",
      title: "Tag Sanity (veredito bruto do QA)",
      type: "string",
      fieldset: "auditoria",
      readOnly: true,
      description:
        "Veredito bruto do Auditor QA antes da fusão com o review_status final (ex.: auto_ok, needs_human, rejected). Só a pipeline escreve. Vazio para fichas publicadas antes da US-A27 (US-A27).",
    }),
    defineField({
      name: "qa_verificacoes",
      title: "Verificações do QA",
      type: "object",
      fieldset: "auditoria",
      readOnly: true,
      description:
        "Os 3 checks feitos pelo Auditor QA, com o valor textual observado em cada um. Só a pipeline escreve (US-A27).",
      fields: [
        defineField({
          name: "cidade_rj",
          title: "Cidade RJ",
          type: "string",
          readOnly: true,
          description: "Ex.: APROVADO / REPROVADO.",
        }),
        defineField({
          name: "consistencia_evidencias",
          title: "Consistência de evidências",
          type: "string",
          readOnly: true,
          description: "Ex.: APROVADO / DIVERGENTE / INSUFICIENTE.",
        }),
        defineField({
          name: "campos_obrigatorios",
          title: "Campos obrigatórios",
          type: "string",
          readOnly: true,
          description: "Ex.: COMPLETO / INCOMPLETO.",
        }),
      ],
    }),
    defineField({
      name: "qa_pendencias",
      title: "Pendências do QA",
      type: "text",
      fieldset: "auditoria",
      readOnly: true,
      rows: 3,
      description:
        "Lista de pendências identificadas pelo QA, quando houver. Ex.: 'Preço em centavos ausente'. Só a pipeline escreve (US-A27).",
    }),
    defineField({
      name: "direcao_arte",
      title: "Direção de arte",
      type: "object",
      fieldset: "auditoria",
      readOnly: true,
      description:
        "Dados de direção de arte gerados pela pipeline pra geração de imagem (conceito, prompts, paleta). Só a pipeline escreve (US-A27).",
      fields: [
        defineField({
          name: "conceito_visual",
          title: "Conceito visual",
          type: "text",
          readOnly: true,
          rows: 3,
        }),
        defineField({
          name: "prompt_principal",
          title: "Prompt principal",
          type: "text",
          readOnly: true,
          rows: 3,
        }),
        defineField({
          name: "prompt_fallback",
          title: "Prompt fallback",
          type: "text",
          readOnly: true,
          rows: 3,
        }),
        defineField({
          name: "paleta",
          title: "Paleta",
          type: "string",
          readOnly: true,
        }),
        defineField({
          name: "foto_alt_sugerido",
          title: "Foto alt sugerido",
          type: "string",
          readOnly: true,
        }),
      ],
    }),
  ],
  preview: {
    select: {
      title: "nome",
      bairro: "bairro",
      media: "foto",
      hasConteudoSensivel: "has_conteudo_sensivel",
    },
    prepare(value) {
      return prepareAtracaoPreview({
        title: value.title,
        bairro: value.bairro,
        media: value.media,
        hasConteudoSensivel: Boolean(value.hasConteudoSensivel),
      });
    },
  },
});
