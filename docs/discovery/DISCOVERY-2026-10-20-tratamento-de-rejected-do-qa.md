# Discovery — Tratamento do `rejected` do Auditor QA (confirmar bloqueio ou devolver à fila)

Data: 20/10/2026 · Sessão de estudo do orquestrador pós-Extrator · Épico A (Agentes)
Status: rascunho para refinamento. Nenhuma story criada no Notion. Sprint: a definir em todas.

## 1. Sinal trazido

Pedido do Rafa: hoje `rejected` vira `needs_human` e o item vai para a lista de bloqueios. Ele quer um fluxo em que valide só "essa ficha deve ser bloqueada para sempre?" e possa decidir que ela NÃO seja rejeitada e volte para a fila.

Fontes: leitura do código (`orquestrador.ts`, `publicar-sanity.ts`, `lista-negra-local.ts`), `data/rejeitados.json`, `output/itens-processados.json`, busca de duplicata no Sprint Board e no Discovery Board (nada sobre este fluxo).

## 1b. Respostas do Rafa às perguntas de esclarecimento (20/10, 10:52)

- Onde decidir (Studio ou relatório + CLI): "não sei ainda" -> segue em aberto; o documento compara as duas.
- Voltar à fila: "voltar para o fluxo de publicação, ou ir para o Sanity" -> dois destinos possíveis, ambos entram como hipótese: (a) voltar ao fluxo de publicação normal do pipeline; (b) ir para o Sanity como rascunho para revisão.
- Objetivo: "criar um novo fluxo para as fichas rejeitadas visando automatizar mais" -> o fluxo não é só um botão de confirmação; a meta é reduzir trabalho manual com rejeitadas. Escopo segue o `rejected` do Auditor QA.
- Quando bloquear (na hora ou só após confirmação): não respondido de forma direta. Mantido como pergunta aberta.

## 2. Como funciona hoje (verificado no código)

1. O `rejected` só nasce do julgamento do Gemini no Auditor QA (prompt: fora do Rio, ou item que é plataforma e não evento). As 3 checagens em código (ano, campos, escopo) só sobem para `needs_human`.
2. No orquestrador, `rejected` vira `review_status = needs_human` e `qa.tag_sanity = rejected` fica gravado em `output/itens-processados.json` (passo 7, disco local, nada vai ao Sanity).
3. Só quando o `publicar-sanity --execute` roda: itens com `tag_sanity = rejected` não viram rascunho e entram em `data/rejeitados.json` (US-A57). Em dry-run nada é gravado.
4. A lista é consultada ANTES do Curador nas rodadas seguintes (`checarNovidade`, `acumularItensProcessados`). Ou seja: depois de entrar, o item nunca mais é reavaliado.
5. Não existe passo em que o Rafa veja "o QA quer bloquear isto" e responda sim/não. O único jeito de desfazer é editar o JSON à mão.

## 3. Diagnóstico

### P1 — Veredito de IA vira bloqueio permanente sem confirmação humana
- Causa: US-A57 liga `rejected` direto à lista de bloqueios; o review_status `needs_human` não impede isso, porque o bloqueio é decidido no `publicar-sanity`, não no Studio.
- Evidência: 4 de 49 entradas da lista vêm do QA (as outras: 23 descartes manuais do Rafa, 15 semeadas do Sanity, 7 rejeições manuais de 28/09). Dos exemplos reais, 1 é acerto claro (`sympla-plataforma-ingressos-eventos`: era a plataforma, não um evento) e 1 é provável acerto com ressalva (`halloween-pucca-brigitte-blair`: endereço em Belo Horizonte/MG, o QA concluiu fora do Rio; veio de re-extração, então depende do texto-fonte estar certo).
- Evidência fraca: são só 2 casos analisados e a taxa real de falso `rejected` NÃO está medida. Não dá para dizer que o QA erra; dá para dizer que, se errar, ninguém vê.
- Impacto: Médio (falso bloqueio some do funil em silêncio). Esforço: Médio. Prioridade sugerida: P2.

### P2 — Sem caminho de volta
- Causa: a lista só tem escrita automática (US-A57, US-A30/A51) e semeadura do Sanity (US-A69, A refinar). Não há comando nem ação de "desbloquear e devolver à fila".
- US-A51 (Rejeição manual não é permanente) resolveu o inverso: item rejeitado à mão que reaparece. Aqui o problema é o contrário.
- Impacto: Médio. Esforço: Baixo a Médio. Prioridade sugerida: P2.

### P3 — O motivo do `rejected` não chega ao Rafa
- Causa: `motivo_gate_local` e outros motivos não vão ao Studio; o `qa_pendencias` é o único texto, e o item barrado nem vira rascunho para ser visto.
- Sem motivo visível, "confirmar bloqueio" vira decisão às cegas. Relaciona-se com a US-A58 (persistir motivo por origem) em reescopo.
- Causa raiz parcial: depende da decisão de reescopo da US-A58. Não forçar conclusão.

## 4. Hipóteses de desenho (para comparar no refinamento, nenhuma decidida)

Ponto de encaixe: a janela entre o fim do pipeline e o `publicar-sanity --execute` (o `rejected` ainda não bloqueou nada).

Estado novo proposto: `rejected` do QA vira "sugerido para bloqueio" (aguardando confirmação). Só entra na lista de bloqueios depois do "sim" do Rafa.

Onde o Rafa decide:
- Opção A, relatório + CLI: seção "Sugeridos para bloqueio" no relatório (com motivo e link do card) e comando para confirmar ou devolver. Menor custo; não toca no Studio.
- Opção B, Studio (Sanity): o item aparece como rascunho marcado "sugerido para bloqueio" e o Rafa usa uma ação/campo. Mais fluido; exige mudar schema e Studio e hoje o item nem vira rascunho.

O que significa "devolver à fila" (destinos citados pelo Rafa):
- Voltar ao fluxo de publicação: o item vira `needs_human` comum e segue no `publicar-sanity` normal.
- Ir para o Sanity: o item vira rascunho no Studio, marcado com o motivo do `rejected`, para o Rafa decidir lá.
- Liberar (detalhe dos dois acima): o item vira `needs_human` comum, segue para publicar, Rafa edita no Studio.
- Reprocessar: tira da lista (se estiver) e roda Curador + Extrator de novo. Útil quando o QA errou por texto-fonte ruim.

Hipótese de automação (objetivo do Rafa, não validada): dividir o `rejected` em duas faixas. Casos de alta certeza (ex.: cidade/UF explícita fora do Rio; item que é plataforma) poderiam bloquear sozinhos, com registro e prazo para o Rafa desfazer. Casos ambíguos iriam para confirmação. Depende da medição da US-A86: sem a taxa de falso `rejected`, não dá para saber o que é "alta certeza". Também depende de decisão do Rafa sobre aceitar bloqueio automático.

Variante de hoje, preservada: se o Rafa não decidir, o padrão seguro é NÃO bloquear (o contrário do que acontece hoje). Isso precisa ser confirmado como regra de produto.

## 5. Contradição com ADRs

Nenhuma ADR de `docs/decisions/` (Cursor ou Agentes) trata da lista de bloqueios. A ADR de evidência literal (US-A2) diz "não desaparecer do pipeline" (padrão da US-A31); esta proposta está alinhada com isso. A US-A57 não tem ADR própria. Se o fluxo mudar o comportamento da US-A57, sinalizar ADR (ver seção 8).

## 6. Histórias rascunhadas

Último ID usado no épico A: US-A85 (conferido no Sprint Board em 20/10). Reconferir antes de criar.

| Story ID | Título | Épico | SP estimado | AC rascunho | Sprint |
|---|---|---|---|---|---|
| US-A86 (provisório) | Spike: medir falso `rejected` do Auditor QA | A | 1 | Hipótese: o QA rejeita itens que o Rafa liberaria. AC1: listar todo `rejected` já gerado (itens-processados + log de rodadas) com o veredito do Rafa (bloquear / liberar). AC2: taxa de falso `rejected` e motivo mais comum. | a definir |
| US-A87 (provisório) | `rejected` do QA vira "sugerido para bloqueio" e só entra na lista de bloqueios após confirmação | A | 3 | Hipótese: confirmação humana evita bloqueio indevido sem aumentar muito o trabalho. AC1: `publicar-sanity` não grava no `rejeitados.json` item sugerido sem confirmação. AC2: relatório lista os sugeridos com motivo e link. AC3: comando confirma ou devolve cada item. | a definir |
| US-A88 (provisório) | Devolver à fila: liberar a ficha ou reprocessar do zero | A | 3 | Hipótese: o Rafa precisa devolver a ficha ao fluxo de publicação ou ao Sanity. AC1: liberar vira `needs_human` publicável (ou rascunho no Sanity, conforme decisão). AC2: reprocessar remove da lista e reentra no Curador. AC3: ambos registrados em log. | a definir |

Dependências: US-A87 e A88 dependem da decisão da seção 9 (onde decidir). A US-A86 pode vir antes e dimensiona o resto.
Antes de criar: reescopar existente tem prioridade. Candidatas a absorver: US-A69 (Sincronizar rejeitados), se virar "gestão da lista de bloqueios". Decisão do Rafa.

## 7. Parking lot (com hipótese)

- Aplicar o mesmo "confirmar antes de bloquear" ao DESCARTADO do Curador. Hipótese: o falso-descarte antes do Extrator é mais caro porque ninguém vê o item (ver US-A58 AC5–AC7 e US-A71). Fora do escopo: precisa de medição própria.
- Auditor QA parar de usar `rejected` para "item é plataforma" e usar tag própria. Hipótese: separar "fora do Rio" de "não é evento" melhora a triagem. Precisa de mais exemplos além do Sympla.

## 8. Decisões tomadas nesta sessão

- Rafa concorda em manter `rejected` virando `needs_human` hoje.
- Rafa quer o fluxo de confirmação (bloquear para sempre vs. devolver à fila) como Discovery, não como story ainda.
- O objetivo do novo fluxo é automatizar mais o tratamento das rejeitadas, não só pedir confirmação.
- Destinos de "devolver à fila": fluxo de publicação ou Sanity (ambos em aberto).
- ADR a considerar: o novo comportamento da lista de bloqueios (confirmação obrigatória) muda a US-A57. Se aprovado, registrar em `docs/decisions/`. Não criada aqui.

## 9. Perguntas em aberto

1. Onde o Rafa decide: relatório + CLI ou Studio? (Rafa: "não sei ainda".)
2. "Devolver à fila": fluxo de publicação ou Sanity? E reprocessar do zero entra ou não?
2b. Quanto de automação o Rafa aceita: bloqueio automático nos casos de alta certeza, com chance de desfazer?
3. Sem resposta do Rafa, o item fica não bloqueado ou fica pendente na lista de sugeridos?
4. Taxa real de falso `rejected` (depende da US-A86).
5. Entradas de origem QA já na lista (4) devem ser revisadas retroativamente?

## 10. Recomendações para o próximo Kickoff

- Rodar a US-A86 primeiro (1 SP); define se vale investir em A87/A88.
- Decidir as perguntas 1 e 2b antes de estimar A87/A88.
- Alinhar com o reescopo da US-A58 (motivo por origem) e com a US-A69.
- Não criar os cards sem conferir de novo o último ID do épico A.
