# Discovery — Categorias Natal, Halloween e Dança no schema e no menu do site

**Data:** 2026-10-24
**Card de origem (Discovery Board, Épico I — Interface):** Categorias/sazonalidades Natal, Halloween e Dança no schema e no site — https://app.notion.com/402e97b095aa816bb408c33171f54451
**Estado de referência:** Handoff-Sprint-22 (Handoffs/Handoffs de Sprint/Handoff-Sprint-22.md)

## Sinal

- Fonte: report do próprio Rafa ao rodar o fluxo de revisão de fichas dos Agentes (Bloco 2, 23/10/2026). Feedback operacional direto, classificado pelo Rafa como sinal forte.
- Fichas que não couberam nas categorias atuais: Chegada do Papai Noel no Taquara Plaza e O Sonho de Natal no BarraShopping (Natal); Halloween do Recreio Shopping (Halloween); Outubro em Dança (Sympla) e Vó, Encontra no Vii (Dança).
- Contexto de calendário: Natal se aproxima e a expectativa é de muitos eventos ligados a ele.
- Não medido: quantidade de fichas únicas de Natal publicadas ou em needs_human (46 arquivos de rodada mencionam "natal", mas isso conta menções, não fichas). Sem dado de GA4 ou de usuário sobre demanda por essas categorias.

## Achados no código e no board

1. **Precedente: Festa Junina.** Virou categoria na Sprint 8 (`Cursor/scripts/recategorizar-sprint8.ts`). A US-I55 (Ocultar categorias sem nenhuma atração publicada — menu lateral e filtro Tipo, Sprint 20) esconde do menu qualquer categoria sem atração. Categoria sazonal some sozinha quando esvazia.
2. **Categoria é valor único por ficha** (`categoria`, tipo string, layout radio em `Cursor/sanity/schemas/atracao.ts`). Uma ficha de Natal perde a categoria anterior (evento, teatro etc.).
3. **Lista fechada em 6 pontos:** `Cursor/sanity/schemas/atracao.ts`, `Cursor/lib/filter-options.ts`, `Agentes do Onde Brincar/src/agents/extrator.ts`, `Agentes do Onde Brincar/src/schemas/extrator.schema.ts`, `Cursor/sanity/components/CatalogoDashboard.tsx`, `Cursor/lib/prompts/image-adapter.ts`. Sem a categoria no Extrator, fichas sazonais caem em "evento" ou em needs_human.
4. **Natureza diferente das três:** Natal e Halloween são sazonais (janela de tempo); Dança é temática e permanente. Halloween (31/10) tem janela que fecha antes de qualquer sprint entregar; por decisão do Rafa entra mesmo assim, e a US-I55 o oculta sozinho quando esvaziar.
5. **ADRs:** nenhum ADR em `docs/decisions/` contradiz a hipótese. O ADR `2026-05-21-i4-1-filtros-home.md` define o filtro Categoria da Home e já suporta a lista dinâmica.

## Diagnóstico

| Problema | Causa raiz | Impacto | Esforço | Prioridade |
|---|---|---|---|---|
| Fichas sazonais e temáticas sem categoria própria; caem em "evento" ou needs_human | Lista de categorias fechada e sem Natal, Halloween e Dança; categoria única por ficha | Médio (Alto em dezembro) | Baixo a Médio | P2 (sobe para P1 se o Natal virar a janela de dezembro) |

Força do sinal: forte para Natal (report do Rafa + calendário); médio para Dança (2 fichas); Halloween com janela curta.

## Histórias rascunhadas

Último ID de Interface no Sprint Board: US-I59 (consultado em 24/10/2026). Sem colisão encontrada nos docs.

| Story ID | Título | Épico | SP estimado (chute) | AC rascunho | Sprint |
|---|---|---|---|---|---|
| US-I60 | Categorias "Natal", "Halloween" e "Dança" no schema, no Extrator e no menu do site | I — Interface | 3 | (1) as três categorias existem nos 6 pontos da lista; (2) o Extrator classifica fichas sazonais e de dança nelas; (3) o menu lateral e o filtro Categoria ocultam a categoria quando vazia (comportamento da US-I55); (4) fichas já publicadas dessas temáticas são recategorizadas por script nos moldes do `recategorizar-sprint8.ts`; (5) teste cobre filtro e ocultação | a definir |

**Hipótese:** com as categorias no menu, o pai que procura programação natalina, de Halloween ou de dança chega às fichas em 1 clique, e o Extrator para de mandar essas fichas para "evento" ou needs_human.

## Parking lot

- **Tag sazonal multi-valor** (alternativa à categoria única): evitaria a perda de "evento" e "teatro", mas exige campo novo e filtro novo. Fica de fora porque o Rafa aceitou a perda de categoria original.
- **Futebol → Esportes (US-A40) e categoria Circo + tag multilocal:** relacionados; devem ser alinhados na mesma passada de schema para não abrir 3 mudanças separadas na lista fechada.

## Decisões tomadas (24/10/2026, Rafa)

1. Natal, Halloween e Dança entram como **categorias únicas**; tudo bem a ficha perder "evento" ou "teatro".
2. Halloween e Dança entram na mesma história que o Natal (não vão para o parking lot).

Candidato a ADR: a decisão de modelar sazonalidade e tema como categoria única (aceitando perder a categoria original). Sinalizado, ADR não criado nesta sessão.

## Perguntas em aberto

- Quantas fichas de Natal, Halloween e Dança existem hoje no Sanity e em needs_human? (define o tamanho do script de recategorização)
- Há URLs com `?categoria=` compartilhadas que precisem continuar funcionando?
- Nomes e slugs finais das categorias (ex.: `natal`, `halloween`, `danca`).

## Recomendações para o próximo Kickoff

- A US-I60 precisa passar por Refinamento antes de entrar no board (persona, cenário, ACs finais, SP validado).
- Alinhar com a US-A40 (Futebol → Esportes) e o card de Circo: uma única mudança na lista fechada de categorias.
- Natal é sensível ao calendário: se a meta é ter a categoria no ar em dezembro, a história precisa entrar numa das próximas sprints. A decisão de sprint fica para o Kickoff.
