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

## 2026-12-12 · Etapa 4 (banco e admin)

Decisões do proprietário: banco **só local** por enquanto (nada remoto), login do admin por **link no e-mail** e admin restrito a **atualizações**.

16. **PGlite para testar as migrações.** A máquina não tem Docker nem PostgreSQL. O PGlite roda o PostgreSQL real em WebAssembly via npm, e os testes conferem restrições, RLS por papel (`anon`, `authenticated`, `service_role`) e o ranking. Um "shim" (`tests/db/supabase-shim.sql`) imita só o que o Supabase fornece (roles, `auth.users`, `auth.uid()`). Limitação: o PGlite é PostgreSQL 19 e o Supabase é anterior; o SQL evita recursos novos.
17. **Teste de mutação nos testes críticos.** Quebrei de propósito a política de leitura e o desempate do ranking para ver se os testes falhavam. O RLS falhou como devia. O desempate **não** falhou: os dados de teste eram fracos (menos vitórias coincidia com id maior). Corrigi os dados, no SQL e no TypeScript, e agora as duas mutações são detectadas.
18. **Ranking no SQL replica a regra do TypeScript** (mesma ordem, posição antes da busca). As duas implementações têm testes com os mesmos casos de desempate.
19. **`strpos` em vez de `LIKE` na busca**, para que `%` e `_` digitados sejam texto literal. Normalização de acento com `translate()`, sem depender da extensão `unaccent`.
20. **`private.is_admin()` com `security definer` e `search_path` vazio**, em schema não exposto pela API. Políticas usam `(select private.is_admin())` para avaliar uma vez por consulta.
21. **`admin_roles` sem escrita pelo site.** Promover alguém a admin exige SQL como `postgres`. O teste garante que um usuário logado não consegue se promover.
22. **Login sem enumeração:** a resposta é a mesma exista o e-mail ou não. `shouldCreateUser: false` impede que o login crie contas. Limite de tentativas por IP e por e-mail em memória (vale por instância; o Supabase também limita a 1 link por minuto).
23. **`getClaims()` para autorizar no servidor**, nunca `getSession()` (recomendação do Supabase: `getSession` não revalida o token).
24. **Gate do admin com `connection()`.** O primeiro build mostrou `/admin` como página estática, porque sem Supabase o gate não lia cookies e o Next pré-renderizou a resposta. Com `connection()`, a barreira sempre roda por requisição.
25. **Redirecionamento pós-login só para `/admin...`** (`safeAdminRedirect`), testado contra `//evil.com`, `https://`, `/\`, `@` e afins.
26. **`generateStaticParams` com placeholder** quando não há atualização publicada. Com Cache Components, lista vazia quebra o build; o placeholder cai no `notFound()` (padrão da documentação do Next).
27. **Tabelas `matches` e `achievements` adiadas.** O jogo não gera ID de partida nem tem catálogo de conquistas exportável; criar tabelas sem fonte de dados seria esqueleto vazio.
28. **npm: não usar `npm install <pacote>` isolado neste projeto.** Duas vezes o npm (bug #4828) apagou do lockfile os bindings opcionais do rolldown, que o Vitest 5 usa. A correção que funcionou foi `rm -rf node_modules package-lock.json && npm install`. Para adicionar dependências, edite o `package.json` e regenere o lockfile, ou confira depois com `grep -c "node_modules/@rolldown/binding-" package-lock.json` (deve dar 16).

## 2026-12-13 · Etapa 5 (integração Roblox)

Decisões do proprietário: **ranking geral** (estatísticas vitalícias, como o jogo), **aceitar** que o Competitivo cubra só quem aparece nos rankings PvP/Bots, **endpoint protegido** para disparar a sincronização, e **iniciais** no lugar de avatar por enquanto.

29. **Estatísticas sem temporada** (migração 4). O código do jogo mostra que partidas, vitórias, XP de ranking e pontos do Competitivo nunca zeram; só o passe zera (`EconomyRules.SyncSeason`). Guardar isso como "temporada" seria rotular dado vitalício como sazonal. A página de ranking trocou "Temporada 1" por "Ranking geral".
30. **O site lê do banco, não do Open Cloud, durante as requisições.** A sincronização grava no banco; as páginas leem com o cliente anônimo e o RLS. Isso protege o orçamento de leitura do jogo, que o Open Cloud divide com os servidores, e permite busca e paginação além do top.
31. **Endpoints e permissões conferidos na documentação oficial** (create.roblox.com/docs/cloud, 2026-12-13): ordered data store `.../scopes/global/entries?orderBy=value desc` (máx. 100 por página), entrada de data store `.../data-stores/{store}/entries/{id}` e usuário `/cloud/v2/users/{id}`, com cabeçalho `x-api-key`.
32. **Ritmo próprio + retry só no recuperável.** Limite de requisições por minuto configurável (padrão 120). Novas tentativas com backoff exponencial e jitter em 429, 5xx e falha de rede; sem retry em 401/403 (chave errada não insiste); timeout de 10 s.
33. **Gravação idempotente via função SQL** (`sync_upsert_players`, só `service_role`). Um lote inválido é desfeito inteiro. A lógica de banco fica testável no PGlite, e o cliente TypeScript vira uma chamada `rpc`.
34. **O parser corrige incoerências em vez de descartar** (vitórias > partidas, headshots > abates, pico < pontos…). Uma inconsistência pequena do jogo não deve tirar o jogador do ranking, e o banco recusaria o lote inteiro.
35. **Histórico em `players.recent_matches` (jsonb, até 10)**, no formato público do site. Registros com fila desconhecida são descartados, em vez de exibidos com um rótulo errado.
36. **Segredo do endpoint comparado em tempo constante** (SHA-256 + `timingSafeEqual`). Trava em memória contra execuções simultâneas na mesma instância.
37. **`revalidateTag("players", "max")` na rota de sincronização.** Escrevi `updateTag` primeiro, mas a documentação do Next diz que ele só existe em Server Actions; em Route Handlers o correto é `revalidateTag`.
38. **Teste de mutação** nos pontos críticos: remover a correção de vitórias, aceitar retry em 4xx e desligar a deduplicação de IDs. Cada mutação derrubou o teste correspondente.

## 2026-12-12 · Primeiro teste real com o jogo

39. **Chave do Open Cloud com menor privilégio de verdade:** restrição por experiência (VECTRA) e, nos data stores, por store (`PlayerProfiles_v1`), só `read`. Vencimento em 30 dias. Restrição de IP fica para quando houver servidor fixo.
40. **Segredos nunca exibidos:** a chave do Roblox foi colada pelo proprietário; o `SYNC_SECRET` foi gerado localmente; a chave secreta do Supabase foi gravada pelo CLI direto no `.env.local`. A checagem mostrou só "preenchida/tamanho".
41. **A API do Supabase devolve chaves secretas mascaradas** sem `--reveal`. O primeiro valor gravado era a máscara (por isso "Invalid API key"). Também por isso os 4 caracteres exibidos antes eram parte da máscara pública, a mesma que o painel mostra.
42. **GRANT explícito para o `service_role`** (migração 5). O shim de testes foi corrigido para reproduzir o Supabase real; sem isso, os testes davam falsa confiança. Há teste garantindo o menor privilégio (sem `delete`, sem `updates`/`admin_roles`).
43. **Entrada no ranking pela regra do jogo** (migração 6): pvp/bots por pontos > 0, Competitivo por partidas > 0. Achado comparando com dados reais: 2 de 5 jogadores tinham pontos e 0 partidas.
44. **E2E herméticos** (`NEXT_DIST_DIR=.next-e2e` + variáveis fixas no `playwright.config.ts`). O resultado dos testes não pode depender do `.env.local` de quem roda.
