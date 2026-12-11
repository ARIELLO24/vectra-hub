# Decisões — Vectra Hub

Formato: data · decisão · motivo · alternativas descartadas.

## 2026-12-11 · Decisões do proprietário

- Nome: **VECTRA** (logo e assets). O GDD do jogo ainda diz "VEKTRA".
- Fonte de dados do MVP: **mock primeiro**, com a interface do provedor pronta para o Open Cloud.
- Ranking: **três abas** (PvP, Contra bots, Competitivo), com PvP como padrão.
- Imagens: uso **aprovado** das artes oficiais (banner, operador, deserto) em `public/images`.

## 2026-12-11 · Decisões técnicas

1. **Next.js 16.5.1 com Cache Components ativo** (padrão do `create-next-app`). Leitura de dados com `"use cache"` + `cacheLife("minutes")`, e dados de runtime dentro de `<Suspense>`. Descartado: desligar o `cacheComponents` para usar o modelo antigo, que vai sair na próxima versão major.
2. **Sem Motion e sem Recharts por enquanto.** As animações do MVP (entrada do hero, skeleton) são CSS puro com `prefers-reduced-motion`; as barras de armas são CSS. Uma dependência entra quando houver um gráfico de fato (por exemplo, evolução por temporada).
3. **Sem Supabase no MVP.** Ainda não há dado real para guardar. O banco entra na etapa 4, junto com a sincronização (ver ARCHITECTURE.md).
4. **Regras do jogo espelhadas em `src/lib/game/rules.ts`** (nível, elos, XP), copiadas dos arquivos Luau e cobertas por testes com valores calculados à mão. As fixtures usam essas regras para que os números sejam coerentes.
5. **Fixtures determinísticas** (PRNG com semente fixa e data de referência fixa). O build e os testes são reproduzíveis, e o Cache Components não reclama de `Date.now()`.
6. **A fonte `opencloud` falha explicitamente** enquanto não estiver implementada, em vez de cair no mock. Isso segue a regra do harness de não misturar dado fictício com real.
7. **Parâmetros de URL inválidos caem no padrão** (Zod `.catch`) em vez de gerar erro. Um link antigo ou editado não quebra a página.
8. **Posição no ranking calculada antes da busca.** Buscar "falcao" mostra a posição real dele, não "1º".
9. **Desempate estável:** pontos ↓, vitórias ↓, robloxUserId ↑.
10. **Jogadores fictícios não têm avatar nem link para o Roblox.** Os IDs começam em 9.100.000.001 e as fotos são iniciais. Nunca usamos a imagem de uma pessoa real como substituta.
11. **Menu mobile com `<details>`.** Funciona sem JavaScript; com JS, fecha no clique e no Esc.
12. **Busca com `next/form` via GET.** Funciona sem JavaScript.
13. **Contraste WCAG calculado** (não estimado): sobre o fundo, `fg` 16.5, `fg-muted` 8.0, `fg-subtle` 5.8, `accent` 7.7. Pior caso: `fg-subtle` sobre `surface-2`, 5.0. O `--fg-subtle` original (#7d848d, 4.38) foi clareado para passar AA.
14. **Cabeçalhos de segurança** (`nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`) e `poweredByHeader: false`.
15. **`turbopack.root` explícito.** Existe um `package-lock.json` em `C:\Users\ariel` que fazia o Next inferir a raiz errada. O arquivo não foi alterado.
