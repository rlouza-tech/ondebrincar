# Discovery — Mini review do fluxo de Agentes quebra a voz editorial

Data: 20/10/2026
Card de origem (Discovery Board, Épico C, Ideia): https://app.notion.com/p/3d5e97b095aa81198e0cf27e22fd5a36
Escopo: **só o fluxo de Agentes** (Extrator grava `mini_review` e `descricao`). Não mistura com o card do pipeline antigo "Texto descritivo inclui frases meta/redundantes…".
Relacionados: US-A37 (Curador: alinhar mini review/descrição à voz editorial), US-A70 (condensarCampo grava o eco do próprio prompt como mini_review), US-A76 (persona "Daniel e Lívia" vazando), US-A82 (Spike: needs_human em ~100% — QA rigoroso demais?).
Handoff de referência: Handoff-Sprint-21 (não existe Kickoff-Sprint-21; é pré-refinamento).

## 1. Fontes de sinal

Feedback operacional (confirmado pelo Rafa em 20/10): diário no card até 19/10, handoff da A37 e medição no corpus de `output/itens-processados*.json` (29 arquivos, 243 slugs únicos, última versão de texto por slug, agrupada por data de processamento).

Limites da medição: regex (não leitura humana); data do merge da A37 aproximada em ~02/10; edições do Rafa no Studio não aparecem nesses dados.

## 2. Medições

| Padrão | ≤30/09 (126 fichas) | 01–06/10 (30) | ≥07/10 (87) |
|---|---|---|---|
| Persona (Daniel/Lívia) | 0 | 9 | 31 |
| "Única apresentação" | 9 | 3 | 4 |
| "Atenção, pais" / vocativo | 28 | 0 | 0 |
| Metalinguagem (regex atual) | 9 | 4 | 3 |

Detalhes:
- Persona pós-01/10: 40 fichas; 39 só no `mini_review`; review_status needs_human 38 / auto_ok 2. Origem: raindrop 13, sympla 12, clubinho 10, ecovilla 5.
- "Única apresentação": 16 no total, todas `evento_pontual`; Clubinho 13 de 16.
- Metalinguagem: 16 no total (ecovilla 6, sympla 5, raindrop 3, demais 2).
- Não medidos de forma confiável: foco no local/comodidades (regex amplo demais, 152 hits, descartado), abertura com CTA de compra, alucinação sobre duração/preço/falta de dados.

## 3. Diagnóstico

### P-1 Persona vazando no mini_review — impacto Alto, esforço Baixo, P1
Evidência forte: 0/126 antes de 01/10 e 40 depois; aparece só depois da A37.
Causa provável (não confirmada): `docs/voice/onde-brincar.md`, carregado inteiro no prompt do Extrator pela A37, traz na linha 25 "Persona âncora: Daniel Mendes, 38, pai da Lívia… Escreva pra ele especificamente" e logo depois "NUNCA citar esses nomes". O nome entra no contexto do modelo; a proibição está na mesma frase. `REGRAS_VOZ` (src/lib/voz-editorial.ts) não tem regra de persona, então `verificarVoz` não pega e não dispara a regeneração.
Já coberto pela US-A76 (Sprint 21). Este discovery só acrescenta a hipótese de causa e a ausência da regra em REGRAS_VOZ.

### P-2 "Única apresentação" indevido — impacto Médio, esforço Baixo, P2
Já existia antes da A37 (7% em ≤30/09), concentrado em Clubinho/`evento_pontual`. Os exemplos de `PROGRAMACAO_TEXTO` no prompt do Extrator (src/agents/extrator.ts, ~l.231 e ~251) contêm "Única apresentação 22 de agosto às 16h".
Causa: hipótese (exemplo copiado pelo modelo); não confirmada, falta ver se a fonte original dizia isso nas 16 fichas.
Achado já registrado na US-A76.

### P-3 "Atenção, pais" — resolvido
28 → 0 após a regra `abertura-alerta-pais`. Nenhuma ação. Serve de referência de que a regra + regeneração funciona.

### P-4 Metalinguagem persistente — impacto Médio, esforço Médio, P2
3–13% por período, sem queda clara; espalhada por origem. A regra `metalinguagem-fonte` existe, então ou a regex é estreita (falso negativo) ou a regeneração não resolve (1 tentativa, depois needs_human). Causa raiz não identificada.

### P-5 Foco no local, CTA de compra, alucinação (duração/preço/falta de dados) — SINAL FRACO
Vem do diário operacional, sem contagem no corpus. Não tratar como achado. Densidade de serviço (≥5 tipos de informação prática no mini_review) tem 40/152 (26%) na medição da A37, mas ela não implementou a regra e não há evidência de dano.

### P-6 Eco do prompt como mini_review — já coberto pela US-A70 (Sprint 21), causa raiz conhecida (condensarCampo).

### Contexto para a US-A82
Persona sozinha explica boa parte dos needs_human nas fichas pós-01/10 (38 de 40 com persona estão needs_human). Ao medir falso-positivo por campo na A82, separar "QA acertou e o texto está ruim" de "QA rigoroso demais".

## 4. Checagem de ADR

- `2026-09-17-us-a2-evidencia-literal-obrigatoria.md`: `descricao` e `mini_review` são reescritas autorais, com a evidência sendo o trecho-fonte. A US-A59 tirou esses campos do gate literal, mas **não achei ADR da A59**.
- Se alguém propuser verificar "única apresentação" (ou duração/preço) contra a fonte dentro do mini_review, isso toca A2/A59. **Não decidi.** Rafa precisa dizer se (a) vale só a troca dos exemplos do prompt, sem verificação contra a fonte, ou (b) abrimos decisão nova (com ADR) sobre evidência em campos autorais.

## 5. Histórias rascunhadas

Último ID no Sprint Board (consulta em 20/10): US-A85. Próximos livres: US-A86 e US-A87.

| Story ID | Título | Épico | SP chute | AC rascunho | Sprint |
|---|---|---|---|---|---|
| US-A86 | Extrator: trocar exemplos de PROGRAMACAO_TEXTO que induzem "única apresentação" | A | 2 | Hipótese: o modelo copia o exemplo "Única apresentação 22 de agosto" do prompt. AC1: nas 16 fichas afetadas, verificar o texto-fonte e registrar quantas realmente tinham "única apresentação". AC2: exemplos reescritos sem a expressão. AC3: re-execução em amostra de Clubinho/evento_pontual sem ocorrência indevida. Sem checagem contra a fonte (decisão 20/10, opção a). | a definir |
| US-A87 | REGRAS_VOZ: medir e ampliar a detecção de metalinguagem | A | 2 | Hipótese: a regex `metalinguagem-fonte` tem falso negativo. AC1: ler as 16 fichas com metalinguagem e classificar por padrão (o que a regex pega, o que não pega). AC2: ampliar a regra só com padrões vistos nesses casos. AC3: teste unitário com os trechos reais. AC4: 3 amostras de borda revisadas para evitar falso positivo ("a fonte de água" continua legítimo). | a definir |

Persona (P-1) **não vira story nova**: já é a US-A76. Recomendo acrescentar à A76: (1) AC de regra `persona-nome` em REGRAS_VOZ para mini_review e descricao; (2) spike da causa: testar o Extrator com e sem a linha de persona do bloco de voz injetado. Isso depende da aprovação do Rafa, não alterei o card.

## 6. Parking lot (só com hipótese)

- **Alucinação de duração/preço quando a fonte omite**: hipótese de que o Extrator completa o que falta. Fica fora porque não há contagem e a verificação contra a fonte toca A2/A59 (seção 4).
- **Abertura com CTA de compra**: hipótese de que o modelo imita linguagem de venda da fonte (Sympla/Uhuu). Fica fora porque falta medir no corpus.
- **Regra de densidade de serviço (≥5 tipos)**: hipótese de que mini_review virando lista de comodidades quebra a voz. Fica fora porque 26% é só contagem e não há julgamento de qualidade.
- **Golden set real para o mini_review**: o AC3 da A37 ficou parcial (8 fichas proxy com texto corrigido sintético). Hipótese: sem golden set real, regressões de voz só aparecem em produção. Fica fora porque é falha do DoD da A37, não story nova (anti-padrão de remediação); melhor entrar como AC da A76 ou A87.

## 7. Decisões tomadas

- Este discovery cobre só o fluxo de Agentes; o card do pipeline antigo continua separado (decisão do Rafa, 20/10).
- Persona fica na A76, sem story duplicada.
- Evidência em campos autorais (seção 4): opção (a). Só trocar os exemplos do prompt; sem verificação de "única apresentação", duração ou preço contra a fonte no mini_review. A2/A59 ficam intactas (Rafa, 20/10).
- US-S22 (Concluída, Sprint 12) fica onde está: sem mexer e sem criar story nova (Rafa, 20/10).
- Foco no local, CTA e alucinação: sem slugs de exemplo, então seguem como sinal fraco no parking lot (Rafa, 20/10).
- Nenhuma decisão exige ADR agora. Se a verificação contra a fonte voltar a ser proposta, vira ADR novo.

## 8. Perguntas em aberto

1. A causa da persona é o bloco de voz injetado? Só se confirma testando com e sem a linha de persona.
2. As 16 fichas com "única apresentação" tinham isso na fonte? (AC1 da US-A86 responde.)
3. Data exata do merge da A37 (usei ~02/10).
4. Foco no local, CTA e alucinação: sem exemplos concretos até agora; seguem como sinal fraco.

## 9. Recomendações pro próximo Kickoff

- Fazer a A76 com o escopo ampliado (regra `persona-nome` + spike da causa) antes de A86/A87.
- A82 deve separar needs_human por motivo (persona, metalinguagem, etc.) para medir o falso-positivo do QA sem o ruído de persona.
- A86 e A87 são pequenas e independentes; refinar depois que a seção 4 for respondida.
- Re-medir o corpus depois da A76 para confirmar que persona caiu a zero.

## 10. Observação sobre o arquivo

Salvo direto no disco. O `git add`/commit no Cursor é por sua conta.
