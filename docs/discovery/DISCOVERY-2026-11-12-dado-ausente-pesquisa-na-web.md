# Discovery — Dado ausente na ficha: pesquisar na web em vez de reprovar ou deixar em branco

Data: 12/11/2026 · Épico A (Agentes) · Rodada completa de 12/11
Status: rascunho para refinamento. Nenhuma story criada no Notion. Sprint: a definir em todas.

## 1. Sinal trazido

Pedido do Rafa (12/11): "o que fazer quando dados específicos estão faltando; por exemplo, falta o endereço, a gente poderia pesquisar por esse lugar no Google".

Fontes desta sessão:
- Rodada de 12/11 (5 fontes, sem limite): 14 itens reprovados pelo Auditor QA (`tag_sanity = rejected`), lista com motivo na conversa da rodada.
- Dois casos resolvidos à mão na mesma sessão, a pedido do Rafa: **Exposição Meme no Brasil** (CCBB RJ) e **Rio Carnaval Expo** (Cidade do Samba). Os dois chegaram com `bairro = "Rio de Janeiro"` (inválido) e `endereco = null`; o endereço foi achado por busca na web em uma consulta cada.
- Código e ADRs lidos: `base-locais.ts` (lookup que já preenche bairro/endereço), `auditor-qa.schema.ts`, ADRs A94 e A100, handoff da A111 (docs/152), discovery de 20/10 sobre o `rejected`.

Limite do sinal: **n = 14 itens de uma única rodada**, mais 2 casos manuais. É suficiente para formular hipótese, não para estimar taxa.

## 2. Como funciona hoje (verificado)

1. O Extrator só aceita valor com **evidência literal na fonte** (ADR A2); A94 reforça: valor cujo trecho não diz o que o campo afirma é descartado.
2. Campo crítico ausente (`endereco`, `bairro`, `local`) bloqueia o `auto_ok` e o QA pode marcar `rejected` quando não consegue comprovar o Município do Rio (foi o caso de Meme e Carnaval Expo: "endereço ausente" virou "geografia reprovada").
3. Já existe um **lookup interno**: `data/local-endereco-map.json` + `data/locais-curados.json` preenchem `bairro`/`endereco` por nome do local (`CampoPreenchidoPorLookup`, `base-locais.ts`). O lookup **não conta como confirmação** do gate (A3/A100); o gate exige 3 confirmações consistentes, ou o local ser curado pelo Rafa via `pnpm promover-local`.
4. Na rodada de 12/11 esse lookup não resolveu os dois locais: "Cidade do Samba" tinha 3 observações com `endereco` vazio (bairro Gamboa) e "CCBB RJ" estava "sem histórico".
5. **Não existe passo de busca externa** para completar dado. A única tentativa de fonte externa (geocodificação para achar o bairro pelo endereço, US-A111) foi despriorizada em 04/11 por falta de chave do Google Geocoding; Nominatim (gratuito) ficou como opção.
6. `rejected` vai para a lista negra local no `publicar-sanity --execute` e some do funil (discovery de 20/10). Nesta rodada, 2 itens recuperáveis estavam entre os reprovados.

## 3. Diagnóstico

### P1 — O QA trata "endereço ausente" e "fora do Rio" como a mesma coisa
- Evidência: dos 14 reprovados de 12/11, **2** eram do Rio com endereço ausente (Meme, Carnaval Expo), **8** eram de Porto Alegre, **2** de São Paulo, **1** era a plataforma Sympla (não é atração) e **1** (`mostra-teatro-infantil-juvenil-em-cena`) veio sem pendência escrita, motivo não identificado. Ou seja, ~79% (11/14) eram reprovações corretas por geografia/natureza; ~14% (2/14) eram recuperáveis.
- Causa raiz: o prompt/veredito do QA usa a ausência de endereço como indício de "não comprovado no Rio", sem distinguir "não sei" de "é fora". Hipótese; **não verifiquei o prompt do QA nesta sessão**.
- Impacto: Médio (2 fichas boas quase foram para a lista negra; sem intervenção do Rafa teriam sumido). Esforço: Médio. Prioridade sugerida: P2.
- Sinal fraco: n = 2 casos recuperáveis.

### P2 — Falta um passo de "completar dado" com fonte externa e rastreável
- Evidência: os dois casos foram resolvidos por 1 busca cada, com fontes convergentes (Diário do Rio, Riotur, Time Out). A busca devolveu também informação útil que a ficha não tinha (datas de temporada, horários), o que sugere ganho além do endereço.
- Causa: o Extrator trabalha só com o texto do card; o lookup interno só sabe o que já foi visto e confirmado.
- Impacto: Médio a Alto se a taxa de needs_human por endereço/bairro for relevante (**não medida**). Esforço: Médio/Alto. Prioridade sugerida: P2, condicionada a uma medição (ver US-A137 abaixo).

### P3 — Risco: a busca "resgatar" o que o QA corretamente reprovou
- Evidência: 11 de 14 reprovados eram corretos. Uma busca que devolve "um endereço" para "Circo Estrelatti" devolveria Porto Alegre, e um passo mal desenhado poderia aceitar qualquer endereço achado.
- O passo de busca precisa **validar que o resultado está no Município do Rio** e nunca promover item cuja busca confirma fora do Rio.
- Impacto: Alto se errado (publicar atração de outra cidade). Prioridade: restrição de desenho, não story separada.

### P4 — Origem do dado pesquisado não fica registrada
- Evidência: hoje o Sanity não guarda a origem da idade (0/664 fichas, A126); o mesmo vale para endereço/bairro. Dado vindo de busca web seria indistinguível de dado da fonte.
- Causa raiz parcial: depende da decisão da US-A126 (gravar origem do dado). Não forçar conclusão.

### P5 — Outros campos ausentes têm perfil de risco diferente (sem sinal próprio nesta rodada)
- Endereço, bairro, link oficial, telefone: fato estável, verificável em mais de uma fonte, baixo risco de busca.
- Data/sessão: fato volátil (caso Babilônia Circus, A116/A136, correção manual de data que não se sustenta). Busca pode ajudar ou piorar.
- Preço, idade, duração: ADR A94 proíbe inventar (preço "não informado" nunca vira 0); A115 deu NO-GO em estimar idade.
- Isto é uma **taxonomia de partida**, não achado medido.

## 4. Contradição com ADRs (parar e decidir antes de refinar)

**Contradição real com a ADR de evidência literal (US-A2) e com a A94.** Hoje "evidência" = trecho literal da **fonte do card**. Dado pesquisado na web não tem trecho na fonte do card; teria de ter evidência = URL e trecho de uma **segunda fonte**. Aplicar a busca exige uma decisão do Rafa: aceitar fonte externa como lastro (e sob quais condições) ou manter A2 e tratar o dado pesquisado só como *sugestão* a confirmar.

Pontos de contato que também mudam de interpretação:
- **A3/A100:** dado vindo de busca não deve contar como confirmação do gate nem criar local curado sozinho; só `promover-local` pelo Rafa cria curado. (Proposta; precisa de OK.)
- **A94 item 2:** preço "não informado" não vira 0; a busca não pode ser usada para contornar isso.
- **A57:** a mudança no tratamento do `rejected` conversa com o discovery de 20/10 (stories provisórias A86–A88 naquela data; **os IDs A86–A88 podem já estar em uso por outras stories, reconferir antes de reaproveitar**).

Nenhuma ADR foi alterada ou criada nesta sessão.

## 5. Opções de desenho (nenhuma decidida)

Ordem de consulta sugerida, do mais barato/seguro ao mais caro:
1. **Base interna** (`local-endereco-map`, `locais-curados`): já existe.
2. **Página oficial linkada no card** (`link_compra` e site do local): custo ≈ 0, mas pode exigir scraping extra.
3. **Geocodificação por nome do local** (Nominatim gratuito; Google Geocoding só se Nominatim reprovar, como na A111).
4. **Busca web com LLM** (Gemini com busca/grounding) ou API de busca: maior cobertura, **custo por consulta não verificado**, e o Rafa quer evitar gasto (A111).

Regras de desenho candidatas:
- Resultado grava `valor` + `evidencia` (URL e trecho da fonte externa) + marca de origem (ex.: `campos_pesquisados`).
- Nunca `auto_ok`: ficha com dado pesquisado vai para `needs_human`, com a fonte visível no Studio. Foi o que fiz à mão em 12/11 (`tag_sanity` ajustado para `needs_human` e nota de override).
- Só dispara quando o **local está nomeado** e a ausência é de endereço/bairro; não dispara para nome genérico/plataforma.
- Resultado fora do Município do Rio = `rejected` confirmado (mantém P3).
- Duas fontes concordantes, ou uma oficial, para aceitar; uma só fonte não oficial = sugestão.

## 6. Histórias rascunhadas

Último ID usado no épico A: **US-A136** (Sprint Board, consulta em 12/11). IDs abaixo provisórios; reconferir antes de criar.

| Story ID | Título | Épico | SP estimado | AC rascunho | Sprint |
|---|---|---|---|---|---|
| US-A137 (provisório) | Spike: quanto do needs_human/rejected por dado ausente é recuperável por busca? | A | 1 | Hipótese: ≥ metade dos itens do Rio com endereço/bairro ausente se resolve por busca com fonte verificável. AC1: levantar itens com `endereco` nulo ou `bairro` inválido nas rodadas de 05/11, 09/11 e 12/11 (+ lista negra de origem QA). AC2: rodar a busca (Nominatim e uma busca web) em amostra e conferir à mão cada resultado. AC3: taxa de acerto, % fora do Rio corretamente barrado, custo por item. | a definir |
| US-A138 (provisório) | QA: "endereço ausente" não é motivo de `rejected` quando o local é nomeado e a cidade não é contradita | A | 2 | Hipótese: separar "não sei" de "é fora" evita lista negra indevida sem deixar passar item de outra cidade. AC1: ausência de endereço sem sinal de outra cidade vira `needs_human`, não `rejected`. AC2: os 8 de Porto Alegre e os 2 de São Paulo de 12/11 seguem `rejected`. AC3: replay dos 14 itens confirma. | a definir |
| US-A139 (provisório) | Passo "completar dado ausente" (endereço e bairro) com fonte externa, evidência registrada e needs_human obrigatório | A | 5 | Depende da decisão da seção 4 e do resultado da A137. AC1: grava valor + URL + marca de origem. AC2: nunca `auto_ok`; não conta como confirmação do gate. AC3: resultado fora do Rio barra o item. AC4: `--dry-run` mostra o que seria preenchido e o custo. | a definir |

SP são chutes iniciais, não estimativa validada.

## 7. Parking lot (com hipótese)

- **Busca para datas/sessões (caso Babilônia Circus, A116/A136).** Hipótese: reler a data em fonte externa reduz fichas vencidas. Fica fora porque data é fato volátil e a A136 já cobre "reler na origem"; precisa do resultado da A137 e da A136 antes.
- **Busca para idade/duração.** Hipótese: classificação indicativa de página oficial preenche idade. Fica fora porque a A115 deu NO-GO em estimar idade e a A94 regula o descarte; precisa de A126 (origem da idade) antes.
- **Google Geocoding pago.** Hipótese: melhor cobertura que Nominatim. Fica fora por custo e porque a chave não existe (A111, 04/11).
- **Aviso de duplicata no passo de inclusão manual.** Hipótese: ao incluir à mão uma ficha reprovada, checar duplicata antes evita retrabalho (a Rio Carnaval Expo já existia como `rio-carnaval-expo` e a inclusão foi barrada; é o caso da **US-A130**, "A refinar", e não precisa de story nova).

## 8. Decisões tomadas nesta sessão

- Meme: incluir a ficha, nome "Exposição Meme no Brasil", endereço do CCBB (Rua Primeiro de Março, 66 – Centro), bairro Centro. Feito: ficha criada no Sanity; `proxima_data` mantida em 12/11 (já era a data da rodada).
- Rio Carnaval Expo: pesquisar endereço e incluir. Endereço achado (Rua Rivadávia Corrêa, 60 – Gamboa); a inclusão foi barrada pelo dedup porque a ficha já existe no Sanity (`rio-carnaval-expo`). **Nada criado.** Pendente: o Rafa decidir se atualiza a ficha existente.
- Os dois itens saíram da lista negra local, com backup.
- Sinalizar ADR: **sim.** "Fonte externa pesquisada pode ser lastro de endereço/bairro" altera a interpretação da A2/A94; registrar em `docs/decisions/YYYY-MM-DD-...` só se o Rafa aprovar. Não foi criada.

## 9. Perguntas em aberto

1. O Rafa aceita fonte externa (página oficial, 2 fontes concordantes) como evidência, ou o dado pesquisado é só sugestão a confirmar? (Contradição com A2, seção 4.)
2. Qual teto de custo por item? A A111 foi despriorizada para evitar gasto.
3. Qual mecanismo: só Nominatim, busca web com LLM, ou ambos em cascata?
4. Dado pesquisado conta como confirmação do gate de local (A3/A100)? Proposta: não.
5. Escopo inicial: só endereço/bairro, ou também link oficial e datas?
6. O que fazer com a Rio Carnaval Expo já existente: atualizar a ficha publicada com o endereço de Gamboa?
7. Qual o motivo do `rejected` de `mostra-teatro-infantil-juvenil-em-cena` (pendências vazias)? Se for erro do QA, é outro sinal para a A138.
8. Taxa real de needs_human por endereço/bairro ausente nas últimas rodadas: **não medida**.

## 10. Recomendações para o próximo Kickoff

- Rodar a **A137 primeiro** (1 SP): dimensiona se A138/A139 valem o investimento. Sem ela, qualquer SP da A139 é chute.
- A **A138** é candidata independente (corrige o falso `rejected` sem depender de busca) e conversa com o discovery de 20/10 sobre `rejected`; avaliar juntos no refinamento.
- Resolver as perguntas 1, 2 e 3 **antes** de estimar a A139.
- Alinhar com A126 (origem do dado), A130 (checagem de novidade) e A136 (releitura de data na origem), que tocam a mesma área.
- Conferir os IDs do épico A de novo (último visto: A136, 12/11).
- Observação do Close de S23, ainda válida: S24 já estava ~1,64× acima do teto; qualquer story nova entra só com corte equivalente.

## Pendências operacionais desta sessão (fora do escopo do discovery)

- `data/` com curadoria da rodada de 12/11 sem commit (precisa de PR de chore antes da próxima rodada).
- Fotos das fichas criadas hoje ainda não geradas (dry-run feito: 10 geram, 3 puladas por falta de direção de arte). A foto da Exposição Meme não foi incluída no dry-run, que rodou antes da criação.
- `git add`/commit deste arquivo fica por conta do Rafa no `Cursor/`.
