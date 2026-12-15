import { describe, expect, it } from "vitest";
import { AbstainReasonsInput } from "../../components/AbstainReasonsInput";
import { atracao } from "../atracao";

/**
 * Sanity's `Rule` builder só existe de verdade dentro do runtime do Studio.
 * Para testar a regra de validação de `duracao_min` sem subir o Studio,
 * simulamos aqui um Rule mínimo que reproduz o comportamento real de
 * `.integer().min().max()` — encadeia os métodos e valida um valor contra
 * o que foi configurado, igual ao validador real faria.
 */
function createFakeRule() {
  let requireInteger = false;
  let minValue: number | undefined;
  let maxValue: number | undefined;

  const rule = {
    integer() {
      requireInteger = true;
      return rule;
    },
    min(value: number) {
      minValue = value;
      return rule;
    },
    max(value: number) {
      maxValue = value;
      return rule;
    },
    validate(value: number): true | string {
      if (requireInteger && !Number.isInteger(value)) {
        return "Deve ser um número inteiro.";
      }
      if (typeof minValue === "number" && value < minValue) {
        return `Deve ser maior ou igual a ${minValue}.`;
      }
      if (typeof maxValue === "number" && value > maxValue) {
        return `Deve ser menor ou igual a ${maxValue}.`;
      }
      return true;
    },
  };

  return rule;
}

function getDuracaoMinValidation() {
  const field = atracao.fields.find((f) => f.name === "duracao_min");
  if (!field || typeof field.validation !== "function") {
    throw new Error("Campo duracao_min ou sua validação não foi encontrado no schema atracao.");
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return field.validation as unknown as (rule: ReturnType<typeof createFakeRule>) => any;
}

describe("atracao schema — duracao_min (US-S48)", () => {
  it("aceita a duração real do Arraial do Planetário (660 min) sem erro de validação", () => {
    const validation = getDuracaoMinValidation();
    const rule = createFakeRule();
    validation(rule);

    expect(rule.validate(660)).toBe(true);
  });

  it("aceita o novo teto de 990 min (16,5h)", () => {
    const validation = getDuracaoMinValidation();
    const rule = createFakeRule();
    validation(rule);

    expect(rule.validate(990)).toBe(true);
  });

  it("continua rejeitando valores absurdos acima do teto (ex.: 10000 min)", () => {
    const validation = getDuracaoMinValidation();
    const rule = createFakeRule();
    validation(rule);

    expect(rule.validate(10000)).not.toBe(true);
  });

  it("rejeita qualquer valor acima de 990 min", () => {
    const validation = getDuracaoMinValidation();
    const rule = createFakeRule();
    validation(rule);

    expect(rule.validate(991)).not.toBe(true);
  });
});

describe("atracao schema — origem (US-S54: renomeado de partner)", () => {
  it("não tem mais campo partner", () => {
    const field = atracao.fields.find((f) => f.name === "partner");
    expect(field).toBeUndefined();
  });

  it("tem campo origem com title 'Origem'", () => {
    const field = atracao.fields.find((f) => f.name === "origem");
    expect(field).toBeDefined();
    expect(field?.title).toBe("Origem");
  });

  it("inclui a opção Raindrop na lista de valores", () => {
    const field = atracao.fields.find((f) => f.name === "origem") as
      | { options?: { list?: Array<{ title: string; value: string }> } }
      | undefined;
    const values = field?.options?.list?.map((option) => option.value) ?? [];

    expect(values).toContain("raindrop");
  });

  it("inclui a opção Uhuu na lista de valores (US-E13)", () => {
    const field = atracao.fields.find((f) => f.name === "origem") as
      | { options?: { list?: Array<{ title: string; value: string }> } }
      | undefined;
    const values = field?.options?.list?.map((option) => option.value) ?? [];

    expect(values).toContain("uhuu");
  });

  it("inclui a opção EcoVilla na lista de valores (US-E18)", () => {
    const field = atracao.fields.find((f) => f.name === "origem") as
      | { options?: { list?: Array<{ title: string; value: string }> } }
      | undefined;
    const values = field?.options?.list?.map((option) => option.value) ?? [];

    expect(values).toContain("ecovilla");
  });

  it("mantém as demais opções históricas (sympla, eventim, clubinho, raindrop, uhuu, ecovilla, outro)", () => {
    const field = atracao.fields.find((f) => f.name === "origem") as
      | { options?: { list?: Array<{ title: string; value: string }> } }
      | undefined;
    const values = field?.options?.list?.map((option) => option.value) ?? [];

    expect(values).toEqual([
      "sympla",
      "eventim",
      "clubinho",
      "raindrop",
      "uhuu",
      "ecovilla",
      "outro",
    ]);
  });
});

describe("atracao schema — canonical_id (US-A9)", () => {
  it("tem campo canonical_id do tipo string", () => {
    const field = atracao.fields.find((f) => f.name === "canonical_id");
    expect(field).toBeDefined();
    expect(field?.type).toBe("string");
  });

  it("não é obrigatório (opcional)", () => {
    const field = atracao.fields.find((f) => f.name === "canonical_id") as
      | { validation?: (rule: ReturnType<typeof createFakeRule>) => unknown }
      | undefined;
    expect(typeof field?.validation).toBe("function");

    const rule = createFakeRule();
    field?.validation?.(rule);

    expect(rule.validate(undefined as unknown as number)).toBe(true);
  });
});

describe("atracao schema — campos de auditoria da pipeline de Agentes (US-A27)", () => {
  it("tem o fieldset 'auditoria', collapsible e collapsed por padrão", () => {
    const fieldset = atracao.fieldsets?.find((fs) => fs.name === "auditoria");
    expect(fieldset).toBeDefined();
    expect(fieldset?.options?.collapsible).toBe(true);
    expect(fieldset?.options?.collapsed).toBe(true);
  });

  it("tem campo tag_sanity, string, read-only, no fieldset auditoria", () => {
    const field = atracao.fields.find((f) => f.name === "tag_sanity") as
      | { type?: string; fieldset?: string; readOnly?: boolean }
      | undefined;
    expect(field).toBeDefined();
    expect(field?.type).toBe("string");
    expect(field?.fieldset).toBe("auditoria");
    expect(field?.readOnly).toBe(true);
  });

  it("tem campo qa_verificacoes, object read-only, com os 3 checks (cidade_rj, consistencia_evidencias, campos_obrigatorios)", () => {
    const field = atracao.fields.find((f) => f.name === "qa_verificacoes") as
      | {
          type?: string;
          fieldset?: string;
          readOnly?: boolean;
          fields?: Array<{ name: string; type: string; readOnly?: boolean }>;
        }
      | undefined;
    expect(field).toBeDefined();
    expect(field?.type).toBe("object");
    expect(field?.fieldset).toBe("auditoria");
    expect(field?.readOnly).toBe(true);

    const subNames = field?.fields?.map((f) => f.name) ?? [];
    expect(subNames).toEqual(["cidade_rj", "consistencia_evidencias", "campos_obrigatorios"]);
    expect(field?.fields?.every((f) => f.readOnly === true)).toBe(true);
  });

  it("tem campo qa_pendencias, text read-only, no fieldset auditoria", () => {
    const field = atracao.fields.find((f) => f.name === "qa_pendencias") as
      | { type?: string; fieldset?: string; readOnly?: boolean }
      | undefined;
    expect(field).toBeDefined();
    expect(field?.type).toBe("text");
    expect(field?.fieldset).toBe("auditoria");
    expect(field?.readOnly).toBe(true);
  });

  it("tem campo direcao_arte, object read-only, com conceito_visual/prompt_principal/prompt_fallback/paleta/foto_alt_sugerido", () => {
    const field = atracao.fields.find((f) => f.name === "direcao_arte") as
      | {
          type?: string;
          fieldset?: string;
          readOnly?: boolean;
          fields?: Array<{ name: string; type: string; readOnly?: boolean }>;
        }
      | undefined;
    expect(field).toBeDefined();
    expect(field?.type).toBe("object");
    expect(field?.fieldset).toBe("auditoria");
    expect(field?.readOnly).toBe(true);

    const subNames = field?.fields?.map((f) => f.name) ?? [];
    expect(subNames).toEqual([
      "conceito_visual",
      "prompt_principal",
      "prompt_fallback",
      "paleta",
      "foto_alt_sugerido",
    ]);
    expect(field?.fields?.every((f) => f.readOnly === true)).toBe(true);
  });

  it("nenhum campo de auditoria é obrigatório (sem backfill retroativo — assumption fechada)", () => {
    const nomes = ["tag_sanity", "qa_verificacoes", "qa_pendencias", "direcao_arte"];
    for (const nome of nomes) {
      const field = atracao.fields.find((f) => f.name === nome) as
        | { validation?: unknown }
        | undefined;
      expect(field).toBeDefined();
      expect(field?.validation).toBeUndefined();
    }
  });
});

describe("atracao schema — status duplicada (US-S64)", () => {
  it("inclui a opção duplicada na lista de valores de status", () => {
    const field = atracao.fields.find((f) => f.name === "status") as
      | { options?: { list?: Array<{ title: string; value: string }> } }
      | undefined;
    const values = field?.options?.list?.map((option) => option.value) ?? [];

    expect(values).toContain("duplicada");
  });

  it("mantém as demais opções históricas de status", () => {
    const field = atracao.fields.find((f) => f.name === "status") as
      | { options?: { list?: Array<{ title: string; value: string }> } }
      | undefined;
    const values = field?.options?.list?.map((option) => option.value) ?? [];

    expect(values).toEqual([
      "operando",
      "encerrada",
      "cancelada",
      "em_obras",
      "esgotada",
      "rejeitado",
      "duplicada",
    ]);
  });
});

describe("atracao schema — conteúdo sensível (US-S75)", () => {
  it("tem flag has_conteudo_sensivel booleana, read-only e oculta", () => {
    const field = atracao.fields.find((f) => f.name === "has_conteudo_sensivel") as
      | { type?: string; readOnly?: boolean; hidden?: boolean }
      | undefined;
    expect(field).toBeDefined();
    expect(field?.type).toBe("boolean");
    expect(field?.readOnly).toBe(true);
    expect(field?.hidden).toBe(true);
  });

  it("tem abstain_reasons como array de objetos com code + category, não string solta", () => {
    const field = atracao.fields.find((f) => f.name === "abstain_reasons") as
      | {
          type?: string;
          readOnly?: boolean;
          of?: Array<{
            type?: string;
            fields?: Array<{ name: string; type: string }>;
          }>;
        }
      | undefined;
    expect(field).toBeDefined();
    expect(field?.type).toBe("array");
    expect(field?.readOnly).toBe(true);
    expect(field?.of?.[0]?.type).toBe("object");
    const subNames = field?.of?.[0]?.fields?.map((f) => f.name) ?? [];
    expect(subNames).toEqual(["code", "category"]);
  });

  it("abstain_reasons usa o input de destaque visual no Studio", () => {
    const field = atracao.fields.find((f) => f.name === "abstain_reasons") as
      | { components?: { input?: unknown } }
      | undefined;
    expect(field?.components?.input).toBe(AbstainReasonsInput);
  });

  it("preview seleciona has_conteudo_sensivel para destacar a ficha na lista", () => {
    expect(atracao.preview?.select).toMatchObject({
      title: "nome",
      bairro: "bairro",
      hasConteudoSensivel: "has_conteudo_sensivel",
    });
  });
});


describe("atracao schema — origem da idade recomendada (US-A126)", () => {
  const nomes = atracao.fields.map((f) => f.name);

  it("tem idade_origem e os valores originais do Extrator, todos somente leitura", () => {
    for (const nome of ["idade_origem", "idade_valor_extrator_min", "idade_valor_extrator_max"]) {
      const field = atracao.fields.find((f) => f.name === nome);
      expect(field, nome).toBeDefined();
      expect(field?.readOnly, nome).toBe(true);
    }
  });

  it("idade_origem aceita só fonte e derivado_livre (sem 'rafa' nem 'estimado')", () => {
    const field = atracao.fields.find((f) => f.name === "idade_origem");
    const lista = (field?.options as { list?: Array<{ value: string }> } | undefined)?.list ?? [];
    expect(lista.map((o) => o.value)).toEqual(["fonte", "derivado_livre"]);
  });

  it("os campos ficam logo depois das idades recomendadas", () => {
    const i = nomes.indexOf("idade_recomendada_max");
    expect(nomes.slice(i + 1, i + 4)).toEqual([
      "idade_origem",
      "idade_valor_extrator_min",
      "idade_valor_extrator_max",
    ]);
  });
});

describe("atracao schema — link de compra no topo (US-O41)", () => {
  it("link_compra fica entre nome e slug", () => {
    expect(atracao.fields.slice(0, 3).map((f) => f.name)).toEqual([
      "nome",
      "link_compra",
      "slug",
    ]);
  });
});
