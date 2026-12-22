# ADR — Ficha servida do cache por 1 hora (US-O42)

**Data:** 22/12/2026 · **Decisão:** Rafa (14/12/2026). Emenda o ADR de 03/11 (US-O34) só para a ficha.

## Contexto

A Active CPU da Vercel chegou a 82,5% do limite do plano grátis (medido em 22/12). A ficha
(`/atracao/[slug]`) lia `searchParams.ref` no servidor, o que a tornava dinâmica: cada acesso,
a maioria de robôs, rodava uma função.

## Decisão

1. A ficha passa a ser estática com regeneração (ISR) a cada 1 hora.
2. O `?ref=` do link "Voltar para a lista" é lido no navegador.
3. Leituras da ficha, das recomendações e da lista de slugs usam o mesmo prazo de 1 hora.
4. Sem webhook. A home continua como na US-O34.

## Consequências

- Ficha publicada, editada ou encerrada pode levar **até cerca de 1 hora** para aparecer no site.
- Medir 7 dias após o merge: CPU por dia, Fast Origin Transfer e ISR Writes, contra os 7 dias anteriores.

## Se algo falhar

- Reverter o commit volta ao comportamento anterior.
- ISR Writes altos: aumentar o prazo.
