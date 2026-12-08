# Discovery — Otimização da voz editorial (método Every) e Fable 5.2 como motor criativo

Data: 17/11/2026
Atualizado em 17/11 (10:52) com as respostas do Rafa sobre autoria e sobre o que "voz errada" significa (ver seções 3 e 8).
Modalidade: Discovery (só abre a investigação; nada foi implementado, nenhuma skill, doc de voz ou prompt foi alterado)
Handoff de referência: Handoff-Sprint-24 (05/11/2026). Não existe Kickoff-Sprint-24; o board do Notion é a fonte do estado.
Relacionados: US-E11 (autoavaliação da ficha contra a voz editorial, Ready, Sprint 25), US-E2 (agente gerador de posts Instagram, A refinar, Sprint 25), US-A143 (eval de concordância pipeline x De/Para, A refinar), US-A76 / US-A86 / US-A87 (voz do Extrator, Discovery de 20/10).

## 1. Fontes de sinal

Dois sinais de mercado/técnico trazidos pelo Rafa. Nenhum vem de métrica ou entrevista do produto. Os dois resumos abaixo são os que o Rafa colou; **não abri os artigos originais** (Every.to e Lenny's, ambos de 16/11/2026), então qualquer detalhe além do resumo está sem checagem.

**Sinal 1 — Every.to, "How I Finally Got AI to Write Like Me" (16/11/2026).** Pedir ao Claude que leia alguns posts e gere um guia de estilo dá resultado fraco e sem prova de que funciona. O método que funcionou: (1) juntar 12-25 posts publicados reais de um mesmo formato; (2) separar cada post num "brief" com a substância (tese, fatos, citações) sem o estilo; (3) montar um juiz que compara, par a par, um rascunho gerado contra o post real e aponta o que diverge; (4) usar um otimizador (GEPA, via DSPy) que reescreve a skill em rodadas, guiado pelas notas do juiz, testando sempre em posts que ficaram fora do treino. Resultado reportado: skill otimizada bateu a escrita à mão em 80-95% dos posts testados.

**Sinal 2 — Lenny's, "How I AI", resenha do Fable 5.2 (16/11/2026).** Descrito como muito forte em tarefas criativas e raciocínio espacial (instruções de montagem a partir de fotos, vídeo animado com personagens de marca) e ainda fraco e "pouco atraente" em design visual/web sem direção forte.

## 2. O que existe hoje (checado em disco e no Notion)

- `docs/voice/onde-brincar.md` (v1.1, 16/07/2026) tem 3,3 KB e é a fonte única de voz para **dois consumidores**: o prompt do Gemini nas fichas (`lib/prompts/voice-adapter.ts`, `PROMPT_VERSION` v1.2.0) e a skill `voice-builder-onde-brincar` para posts. O próprio doc diz: mudança de tom entra nele primeiro e, no lado Gemini, exige incrementar `PROMPT_VERSION`. (Detalhe: o cabeçalho ainda diz "Skill de posts sociais (Claude, a criar)"; a skill já existe.)
- Voz de **posts sociais**: o ciclo semanal (US-A1) chegou à S30 no Handoff-RedesSociais-v7, com S31 já com arquivo de prompts. Há 20 arquivos `prompts-gemini-sNN-*.md` (S11 a S31) em `Claude outputs/Redes Sociais/Prompts Gemini/`, mais 2 arquivos de posts completos (S10, S11) em `.../Posts/`. As legendas de Facebook ficam no Notion (board US-A1).
- **LinkedIn:** não achei nenhum post de LinkedIn nos handoffs de redes sociais, nos arquivos de posts nem nos prompts. Não consegui confirmar que existe corpus de LinkedIn.
- Voz das **fichas** (Gemini/Extrator): tem medição real, no Discovery de 20/10 (`DISCOVERY-2026-10-20-mini-review-voz-editorial.md`): persona vazando no `mini_review` (0 de 126 fichas até 30/09; 40 fichas depois de 01/10), "única apresentação" indevido (16), metalinguagem (16). Tudo no fluxo de Agentes, não nos posts.
- Imagem do carrossel hoje: Gemini via Chrome (skill `gemini-imagens-instagram-onde-brincar`). Na S30, 7 imagens com texto 100% correto de primeira (Handoff-RedesSociais-v7). Os problemas relatados no mesmo handoff são de automação, não de qualidade: imagem em branco até recarregar a conversa, marca "onde brincar." quebrando em duas linhas no slide 3, download pelo ícone do Gemini nunca testado.
- Gemini recusa gerar imagem de atração com personagem licenciado (regra já registrada; a S30 deixou duas atrações de fora por isso).

## 3. Diagnóstico

### D1 — Otimizar a skill de voz com brief + juiz + otimizador
- **Descrição:** testar se o método da Every calibra a `voice-builder-onde-brincar` melhor que ajuste manual quando o tom sai errado.
- **Impacto:** Médio, com incerteza alta. Só vale se a voz dos posts estiver errando com frequência (D3).
- **Esforço:** Alto. Exige corpus, brief por post, juiz validado, ambiente com DSPy/GEPA e tempo de execução; nada disso existe no repo.
- **Prioridade recomendada:** P3 (investigar barato antes de construir).
- **Evidência:** fraca. É um achado de mercado de **um** autor, com a evidência dentro do artigo e não verificada por nós.
- **Três restrições específicas do Onde Brincar que o artigo não cobre (e que mudam o desenho):**
  1. **Ground truth.** O método compara o rascunho contra o post **que um humano escreveu**. Os posts do Onde Brincar publicados desde o início do ciclo semanal foram, em geral, escritos pelo Claude com a skill e aprovados/editados pelo Rafa. Otimizar contra eles mede fidelidade à própria skill, não à voz do Rafa. **Confirmado pelo Rafa (17/11): ele não escreveu nenhum texto sozinho, então o corpus autoral é zero.** Hoje o método da Every não tem a referência que exige. **Atualização (17/11, 10:54): o Rafa disse que pode escrever os textos que o método pedir; isso entra como etapa explícita da US-E26 (AC0), e não é um bloqueio.** Fica de pé a diferença entre dois tipos de referência: textos autorais (o que o método pede) e correções/aprovações sobre rascunhos do Claude (preferência, não autoria); a E26 usa o primeiro. O texto publicado final (depois da edição do Rafa) também não está guardado de forma consultável: o Status "Publicado" é manual e os arquivos de disco guardam o rascunho.
  2. **Formato único.** O método pede 12-25 posts do mesmo formato. Aqui há pelo menos três formatos (legenda de carrossel de Instagram, post de grupo de Facebook com 3 atrações, e LinkedIn, do qual não achei corpus). Um otimizador por formato multiplica o esforço.
  3. **Fonte única de voz compartilhada.** Se o otimizador reescrever só a skill, a skill passa a divergir de `docs/voice/onde-brincar.md`, que é também o que alimenta o prompt do Gemini. Se reescrever o doc, mexe no prompt das fichas (exige `PROMPT_VERSION` novo e re-medição). Ver seção 4.
- **Lição da própria casa:** o Discovery de 20/10 levantou a hipótese de que o doc de voz inteiro injetado no Extrator (A37) trouxe a persona Daniel/Lívia para dentro do contexto e causou o vazamento (0 → 40 fichas). Hipótese não confirmada, mas ilustra o risco: uma reescrita automática do guia pode introduzir efeito colateral que só aparece em produção, e o otimizador só enxerga o que o juiz mede.

### D2 — Falta um corpus de referência (golden set) de voz, e isso trava três coisas ao mesmo tempo
- **Descrição:** o Discovery de 20/10 já registrou que o AC3 da US-A37 ficou parcial (8 fichas proxy com texto corrigido sintético) e que, sem golden set real, regressões de voz só aparecem em produção. A US-E11 (juiz de voz no pipeline) e a US-A143 (concordância pipeline x De/Para) também dependem de referência humana. O método da Every exige o mesmo insumo.
- **Impacto:** Médio-Alto, porque destrava E11, A143 e qualquer otimização futura.
- **Esforço:** Baixo a Médio. O trabalho é decidir onde guardar o texto final aprovado e registrar o diff nos próximos ciclos; não depende de ferramenta nova.
- **Prioridade recomendada:** P2.
- **Evidência:** forte para fichas (três consumidores diferentes pedem a mesma coisa), fraca para posts sociais.
- **Observação:** o juiz do método da Every é **baseado em referência** (compara contra o post real). A US-E11 usa autoavaliação **baseada em regras** (contra `docs/voice/onde-brincar.md`). São primos, não a mesma coisa; vale não tratar E11 como "o juiz pronto" nem duplicar trabalho.

### D3 — A dor é real hoje? (pergunta 3 do Rafa)
**Resposta curta: sim, a dor é real, mas é de três tipos diferentes e só um deles é de estilo.** O Rafa confirmou (17/11) que "voz saiu errada" cobre: (a) expressão que ele não gosta; (b) regra de conteúdo que não está de acordo; (c) repetição, várias fichas com a mesma expressão várias vezes. Disse que (c) já aconteceu. É relato dele, sem contagem; não há número em disco.
- **Fichas (Extrator/Gemini):** dor real e medida (Discovery de 20/10), já com stories em andamento (A76, A86, A87; A87 consta Concluída na Sprint 21). Mas o Extrator é o Gemini com o doc de voz injetado, e não a skill `voice-builder` que o Sinal 1 mira.
- **Posts sociais (skill voice-builder):** **não consigo dizer quantas vezes a voz saiu errada, porque esse número não é registrado em lugar nenhum que eu tenha achado.** O que há são ajustes pontuais documentados: Handoff-RedesSociais-v4 (abertura trocada para tom mais pessoal/informal, a pedido do Rafa), Handoff-RedesSociais-v5 (quatro "correções explícitas": não citar indefinição de data, link real no texto, nenhum juízo de valor sobre preço, Grupo explícito no título do Notion; só as três primeiras tocam o texto, e são regras de conteúdo, não de tom), e a preferência registrada de abertura variada por post no Facebook. O Handoff-v7 (S30) não registra ajuste de voz. Li inteiros o v5 (trechos), v4 (trechos) e v7; busquei por palavra-chave no v3 a v6 e **não li v1, v2 e v6 por inteiro**.
- **Efeito da resposta do Rafa:** (b) e (c) não são problemas de estilo no sentido do método da Every. (b) é regra, e a infraestrutura para isso já existe (`REGRAS_VOZ` + `verificarVoz` + regeneração, como a regra `abertura-alerta-pais`, que levou "Atenção, pais" de 28 para 0). (c) é **mensurável sem juiz e sem corpus autoral**: contagem de expressões e n-gramas repetidos entre fichas publicadas e entre legendas. (a) é lista de expressões vetadas, que só o Rafa pode preencher. Hipótese, não testada: boa parte da dor se resolve com regra + lista de vetos + medição de repetição, sem otimizador.
- **Leitura honesta (antes da resposta do Rafa):** as correções registradas são de **regra de conteúdo** (data, preço, link, repetição entre canais), que o método da Every não resolve (ele calibra estilo). Não há evidência de que o problema seja "o tom sai errado". Sem esse número, otimizar a voz é uma ideia interessante sem evidência de problema; com ele, vira decisão informada.
- **Impacto/esforço de medir:** Alto retorno e esforço Baixo → entra em D2.

### D4 — Fable 5.2 como motor criativo alternativo
- **Descrição:** testar Fable 5.2 para ilustração de carrossel ou variações de arte.
- **Impacto:** Baixo hoje. **Não há dor de qualidade de imagem registrada**: a S30 saiu com texto 100% correto de primeira. As dores do fluxo de imagem são de automação do Gemini no Chrome.
- **Esforço:** Médio, com **incógnita grande**: não sei se o Fable 5.2 gera imagem nativamente no ambiente do Rafa, a que custo, e se tem a mesma recusa a personagem licenciado. O resumo do Sinal 2 fala de instruções a partir de fotos e vídeo animado, não de geração de imagem estática para carrossel.
- **Prioridade recomendada:** P4. Parking lot com hipótese (seção 6).
- **Evidência:** fraca. Resenha de terceiros, não verificada, sem teste nosso.
- **Guard-rail registrado (decisão do Rafa, no pedido):** Fable 5.2 **não** entra em nada de UI/landing page do site. O próprio sinal diz que ele é fraco nisso sem direção forte, e o site (Next.js + Tailwind + tokens em `docs/design-tokens.md`) já tem direção definida. Registrado como decisão, sem ADR (ver seção 7).

## 4. Checagem de ADR e convenções

Li `2026-05-19-s4-5-voice-adapter.md` (voz fica em `lib/prompts/voice-adapter.ts`, composta em `prompt.ts`) e `2026-06-03-s4-1d-few-shot-calibration.md` (experimento de few-shot, status "aguarda run pós-implementação"). Nenhum dos dois proíbe juiz LLM ou otimização automática de prompt, e a busca por "juiz/judge/autoavaliação" em `docs/decisions` não retornou ADR.

**Ponto a decidir pelo Rafa (não decidi):** a convenção no cabeçalho de `docs/voice/onde-brincar.md` diz que a voz tem uma fonte única, lida pelo prompt do Gemini e pela skill de posts, e que mudança de tom entra primeiro no doc. Um otimizador que reescreva a skill separadamente **quebra essa convenção**. Opções: (a) otimizar só para produzir sugestões de edição no doc, aplicadas à mão e com `PROMPT_VERSION` novo se mudar o lado Gemini; (b) separar formalmente a voz de posts da voz de fichas (decisão nova, com ADR). Isso só precisa ser decidido se um teste da seção 5 der resultado positivo.

## 5. Histórias rascunhadas

IDs consultados no Sprint Board em 17/11: épico A vai até **US-A143**; épico E vai até **US-E24**. Próximos livres: US-E25 e US-E26. Nenhuma das duas foi criada no Notion. SP é chute inicial, não estimativa.

| Story ID | Título | Épico | SP estimado | AC rascunho | Sprint |
|---|---|---|---|---|---|
| US-E25 | Medir a voz errada: repetição de expressões, lista de vetos do Rafa e taxa de correção do texto final | E | 2 | **Hipótese:** se registrarmos, por ciclo, o diff entre o rascunho do Claude e o texto que o Rafa de fato publicou, dá para dizer com número se a voz sai errada e que tipo de correção domina (voz, factual, formato). AC1: definir onde o texto final aprovado fica guardado (por ciclo, por formato) sem depender do Status manual. AC2: registrar o diff de 4 ciclos consecutivos, classificando cada correção em voz / factual / formato. AC3: relatório com n, taxa de correção por categoria e 5 exemplos reais de "voz errada", se existirem. AC4 (novo, 17/11): medir repetição no corpus existente: as 20 expressões/n-gramas mais repetidas entre as fichas publicadas e entre as legendas S11-S31, com contagem; o Rafa marca quais considera ruins. AC5 (novo): lista inicial de expressões vetadas, preenchida pelo Rafa a partir do AC4 e das correções passadas dele. Sem alterar `REGRAS_VOZ`, skill ou doc de voz nesta story. | a definir |
| US-E26 | Spike: método brief + juiz + otimizador em 1 formato, offline | E | 5 | **Hipótese:** um guia de voz otimizado pelo método da Every supera o guia atual em pelo menos 70% dos pares numa amostra retida, em um formato (legenda de carrossel do Instagram). **Condição de entrada:** US-E25 mostrar taxa de correção de voz relevante (limiar a definir pelo Rafa) e o Rafa escrever o corpus de referência (AC0). Sem alterar a premissa do método: a referência são textos autorais do Rafa. AC0 (etapa do Rafa): escrever 12-25 textos do mesmo formato (formato a escolher por ele, sugestão: legenda de carrossel do Instagram). Para evitar o passo de separar substância de estilo depois, o Claude entrega ao Rafa o brief de cada texto (atração, fatos da ficha, tese) a partir de atrações já publicadas, e o Rafa escreve o texto na voz dele; assim cada par brief → texto autoral já nasce pronto. O Rafa define o tempo que topa gastar; a quantidade final (12-25) sai disso. Separar antes: ~1/3 dos textos fica fora do treino, só para teste. AC1: briefs (substância sem estilo) dos textos (um por texto escrito pelo Rafa). AC2: juiz par-a-par validado contra 5 julgamentos do próprio Rafa (concordância reportada com n). AC3: comparação guia atual x variante otimizada em amostra de teste que não participou do treino. AC4: custo e tempo da rodada registrados. AC5: **nenhuma alteração** em skill, `docs/voice/onde-brincar.md` ou `PROMPT_VERSION`; saída é relatório. | a definir |

Dependência: US-E26 não faz sentido antes da US-E25. Sobreposição a tratar no refinamento: a US-E11 (juiz baseado em regras) e a US-A143 (concordância) devem consumir o mesmo corpus da US-E25, em vez de montar cada uma o seu.

## 6. Parking lot (só com hipótese explícita)

- **Fable 5.2 para variações de arte do carrossel.** Hipótese: o Rafa prefere as variações do Fable às do Gemini em pelo menos metade de uma amostra cega de capas e slides, sem recusa por IP licenciado e com texto correto. Fica fora porque não há dor de qualidade de imagem registrada (S30: texto 100% correto de primeira), porque não sei se o Fable gera imagem estática no ambiente do Rafa, e porque o resumo do sinal vem de terceiros. Só reabrir se a incógnita de capacidade e custo for respondida.
- **Fable 5.2 para vídeo/animação de marca (stories, Reels).** Hipótese: o ponto forte reportado (vídeo animado com personagem de marca) abre um formato que o Onde Brincar não produz hoje. Fica fora porque não há formato de vídeo no ciclo semanal nem decisão de produto sobre vídeo.
- **Otimizar a voz do Extrator (fichas) com o mesmo método.** Hipótese: o corpus de fichas revisadas pelo Rafa no Studio (De/Para) serve como ground truth humano melhor que o dos posts. Fica fora porque o De/Para hoje fica em `.md` de handoff e a US-A143 ainda tem como assumption em aberto se o formato é legível por máquina; e porque a voz das fichas já tem stories em curso (A76/A86/A87/E11).

## 7. Decisões tomadas

- Este discovery só abre a investigação; nada é implementado (Rafa, 17/11).
- Fable 5.2 fica **fora** de qualquer trabalho de UI ou landing page do site (Rafa, 17/11).
- "Voz errada" fica definida, para este discovery, como três coisas: expressão vetada pelo Rafa, regra de conteúdo e repetição entre fichas (Rafa, 17/11). O Rafa não tem texto autoral hoje; se o método for testado, ele escreve o corpus como etapa da US-E26 (Rafa, 17/11).
- Nenhuma decisão exige ADR agora. Se um teste positivo levar a mexer na fonte única de voz (seção 4), vira ADR novo.

## 8. Perguntas em aberto

1. Existe LinkedIn do Onde Brincar com posts publicados? Não achei corpus em disco. Se não existe, a pergunta 1 do Rafa vale só para Instagram e Facebook.
2. Quando o Rafa edita um rascunho antes de publicar, o texto final fica guardado em algum lugar? (Notion do board US-A1 tem o texto do Facebook, mas não consultei as páginas: o limite de query do Notion estourou na S30 e não quis gastar a cota.)
3. ~~Quantos textos o Rafa escreveu sozinho?~~ Respondido (17/11): nenhum até agora, mas ele pode escrever os que o método pedir. Vira a etapa AC0 da US-E26. Ainda em aberto: quantos ele topa escrever, em quanto tempo, e em qual formato.
4. ~~O que é "voz saiu errada"?~~ Respondido (17/11): expressão que o Rafa não gosta, regra de conteúdo fora do acordado, e repetição da mesma expressão em várias fichas. Falta saber: **qual a frequência?** (o AC4 da US-E25 mede a repetição) e **quais expressões** ele veta (AC5).
4b. Em quais fichas/posts a repetição aconteceu? Se o Rafa lembrar de 2-3 exemplos concretos, o AC4 da E25 já ganha caso de teste.
5. Fable 5.2: gera imagem estática? A que custo? Recusa personagem licenciado? Está acessível no fluxo do Rafa (Claude Code/Cowork)?
6. Os artigos originais confirmam o que o resumo diz (80-95%, n do teste, tipo de conteúdo)? Pode ser um caso de escritor com muito corpus próprio; o nosso é menor e de autoria mista.

## 9. Recomendações para o próximo Kickoff

- A US-E25 é pequena, independente e barata; é o único item daqui que gera número. Se couber, vale entrar cedo para ter dados antes de qualquer decisão sobre otimização. Quem decide o corte é o Rafa no Kickoff (a Sprint 25 já tem E11, E2, E3 e E24 em Ready/A refinar).
- A US-E26 **não** deve entrar em sprint antes de a E25 ter resultado. Com o AC0 (Rafa escreve o corpus) o método volta a ser viável; o custo novo é o tempo do Rafa. Pode ser descartada se a E25 mostrar que regra + lista de vetos resolve. Os textos do AC0 também servem de golden set para a US-E11 e a US-A143.
- Com (c) confirmada, a E25 deixa de ser só "baseline" e passa a medir um problema que o Rafa já reconhece. Refinar junto com a US-A87 (metalinguagem em `REGRAS_VOZ`) para evitar duas rotinas de detecção de padrão no mesmo texto.
- No refinamento da US-E11 e da US-A143, alinhar que o corpus de referência é um só, e decidir se a E11 consome o diff da E25.
- Nada a verificar de pré-requisito técnico além de decidir onde guardar o texto final aprovado (AC1 da E25).
- Fable: sem ação até alguém responder a pergunta 5.

## 10. Observação sobre o arquivo

Salvo direto em disco, em `Cursor/docs/discovery/` (a pasta ativa; a `docs/discovery` da raiz é a mais antiga). O `git add`/commit no Cursor fica por sua conta. Nenhum card foi criado no Notion nem story alterada.
