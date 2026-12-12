# Progresso — Vectra Hub

## Estado atual (2026-12-13)

| Etapa | Estado |
|---|---|
| 1. Fundação | concluída |
| 2. MVP com dados de demonstração | concluída |
| 3. (roadmap do harness: MVP de páginas) | concluída junto com a 2 |
| 4. Backend: migrações, consultas, admin, testes | concluída; **migrações aplicadas no Supabase** (projeto VECTRA, 2026-12-12) |
| 5. Integração Roblox | **concluída**: primeiro teste autorizado com o jogo real em 2026-12-12, conferido pelo proprietário |
| 7. Lançamento | publicado; Lighthouse e verificação de acessibilidade feitos em 2026-12-12; falta o teste manual com leitor de tela |

- Repositório: https://github.com/ARIELLO24/vectra-hub (**privado**). Commit inicial `71fe47d`, autorizado pelo proprietário.
- **Publicado em https://vectra-hub.vercel.app** (Vercel, plano Hobby, conta `ariello24`), com autorização do proprietário em 2026-12-12. O projeto da Vercel está ligado ao repositório: **todo push no `master` publica automaticamente**.

## Produção (Vercel)

- Deploy feito pela CLI, com `.vercelignore` impedindo o envio de `.env*`, builds e artefatos de teste.
- 11 variáveis de produção cadastradas pela CLI direto do `.env.local`, sem exibição; as 4 chaves estão como **sensíveis**: `SUPABASE_SERVICE_ROLE_KEY`, `ROBLOX_OPEN_CLOUD_API_KEY`, `SYNC_SECRET` e `CRON_SECRET`.
- Fontes em produção: `VECTRA_DATA_SOURCE=supabase`, `VECTRA_CONTENT_SOURCE=supabase`, `SYNC_TOP_PER_BOARD=50`.
- Sincronização automática: Vercel Cron (`vercel.json`), **1×/dia às 09:00 UTC** (06:00 em Brasília; o plano Hobby tem tolerância de até 59 min). O GET exige `Authorization: Bearer <CRON_SECRET>`, enviado pela própria Vercel.
- Verificação no ar (de fora, como visitante): 8 rotas respondem; dados reais sem aviso de demonstração; atualizações com as datas certas; login aparece; cabeçalhos de segurança + HSTS; `/api/sync` sem senha → 401 (POST e GET). Busca dos **valores reais** das 3 chaves secretas em 15 arquivos JS entregues ao navegador: **nenhum encontrado**.
- Supabase Auth ajustado (2026-12-12): Site URL `https://vectra-hub.vercel.app`; Redirect URLs `https://vectra-hub.vercel.app/auth/confirm` e `http://localhost:3000/auth/confirm`. Conferido recarregando o painel.
- **2026-12-12: login no painel testado de ponta a ponta no site publicado pelo proprietário** (e-mail padrão → `/auth/confirm` → `/admin` com as atualizações).

## Supabase (projeto VECTRA, `pbivhqrxkdkalihjxprm`, us-west-2, PostgreSQL 17)

- 2026-12-12: com autorização do proprietário, as 4 migrações foram aplicadas via Supabase CLI (`db push --remote`), depois de uma simulação (`--dry-run`). `migration list` mostra as 4 iguais no local e no remoto.
- Conferido no banco real, só com consultas de leitura (`--read-only`): 7 tabelas, todas com RLS; 9 políticas; `leaderboard()` antiga removida; `sync_upsert_players` executável só por `service_role` (não por `anon` nem `authenticated`); `anon` sem acesso a `admin_roles` e `sync_runs`; `authenticated` sem `update` em `players`.
- `supabase db advisors --level info`: 0 avisos de nível warn/error; 5 itens informativos. `sync_runs` sem política é intencional (só `service_role`). FK `updates.created_by` sem índice: irrelevante no volume atual. 3 índices "não usados": banco vazio.
- 2026-12-12, com autorização: `supabase/seed.sql` aplicado. Temporada T1 ativa; as 4 atualizações estão como **rascunho**.
- `.env.local` (fora do Git) criado com `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` (lidas pelo servidor em runtime); `VECTRA_CONTENT_SOURCE=file` e `VECTRA_DATA_SOURCE=mock` até haver conteúdo publicado e jogadores sincronizados.
- Build com essas variáveis: `/admin` redireciona para `/admin/login`, que mostra o formulário; `/api/sync` responde `not_configured` (sem chave do Roblox).
- Teste real de acesso como visitante (API REST com a publishable key): rascunhos invisíveis (`[]`); temporadas, `leaderboard()` e `hub_overview()` legíveis; leitura de `admin_roles`, gravação em `updates` e chamada de `sync_upsert_players` **bloqueadas** (HTTP 401, `42501 permission denied`).
- Login: Site URL `http://localhost:3000` e Redirect URL `http://localhost:3000/auth/confirm` configuradas pelo proprietário. No plano gratuito os modelos de e-mail não podem ser editados sem SMTP próprio, então o site passou a aceitar o link do e-mail **padrão** (`/auth/confirm?code=...`, `exchangeCodeForSession`, PKCE), além do formato com `token_hash`.
- Usuário criado pelo proprietário (Auto Confirm) e, com autorização, registrado em `admin_roles` (1 usuário, função `admin`).
- **2026-12-12: login testado de ponta a ponta pelo proprietário, com Supabase real.** Pediu o link em `/admin/login`, recebeu o e-mail padrão, entrou no painel e viu os 4 rascunhos.
- Variáveis do Supabase renomeadas para `SUPABASE_URL`/`SUPABASE_PUBLISHABLE_KEY`, lidas no servidor em tempo de execução (antes eram `NEXT_PUBLIC_*` e ficavam presas no build). Com isso, os E2E rodam com o Supabase vazio e continuam cobrindo o estado "não configurado" mesmo com o `.env.local` presente.
- **2026-12-12: o proprietário publicou as 4 atualizações pelo painel** (Server Action `setUpdateStatus` com usuário real). `.env.local` passou a usar `VECTRA_CONTENT_SOURCE=supabase`; depois do rebuild, `/updates`, a home e as páginas de detalhe mostram o conteúdo do banco, e um slug inexistente mostra "Página não encontrada".
- Observação de operação: ao trocar de build, **pare o servidor antigo de verdade** (no Windows, encerrar o `npx` pode deixar o processo `node` vivo na porta). Um servidor antigo esquecido regenerou `/updates` com a fonte antiga, e o servidor novo entregou essa cópia uma vez como `STALE` antes de se corrigir. Não era bug de código.
- Datas: `published_at` é gravado no clique em "Publicar". Por decisão do proprietário, as 4 atualizações iniciais voltaram às datas originais (11/12, 11/12, 10/12 e 30/11/2026, meio-dia UTC), com um `update` único no banco feito com autorização. Conferido em `/updates`, na home e no detalhe depois da revalidação (~10–20 s). As próximas publicações usam a data do clique; um campo de data no formulário fica como melhoria opcional.
- **Ainda não feito:** criar e editar pelo painel com usuário real (publicar já foi), chave do Roblox, `service_role` no servidor e qualquer dado de jogador.

## Etapa 5: primeiro teste real (2026-12-12)

- API key do Open Cloud criada pelo proprietário (nome `SiteRanking2027`, vence em 11/01/2027), **só leitura**: `universe-datastores.objects:read` restrita ao store `PlayerProfiles_v1` do VECTRA, `universe.ordered-data-store.scope.entry:read` restrita ao VECTRA e `user.profile:read`. Sem restrição de IP por enquanto. O filtro de texto do Roblox recusou a criação enquanto havia descrição em português; sem descrição, passou.
- Chave guardada só no `.env.local` (não passou pelo chat). `SYNC_SECRET` gerado localmente; chave secreta do Supabase gravada pelo CLI sem exibição.
- **Bugs reais encontrados e corrigidos:**
  1. A chave secreta do Supabase veio **mascarada** da API de gerenciamento; foi preciso `--reveal`.
  2. **Projetos novos do Supabase não concedem privilégios de tabela ao `service_role`.** O shim de testes assumia o contrário, por isso os testes passavam. O shim foi corrigido (agora reproduz a falha) e a migração `20261213010000_service_role_grants.sql` concede só o necessário (sem `delete`, sem `updates`/`admin_roles`).
  3. **Regra de entrada no ranking diferente da do jogo:** dois jogadores tinham pontos e 0 partidas e sumiam do site. A migração `20261213020000_leaderboard_game_rule.sql` e o TS agora usam pontos > 0 (pvp/bots) e partidas > 0 (Competitivo).
- Resultado: sincronização com `SYNC_TOP_PER_BOARD=5` → `status: ok`, 5 listados, 5 gravados, 0 falhas, em ~14 s. Segunda execução idêntica, sem duplicar (5 jogadores, 10 linhas de estatística, 5 de Competitivo). Ranking PvP vazio no jogo (nenhuma partida só entre jogadores).
- **Conferido pelo proprietário:** a ordem do ranking contra bots e o nível do próprio perfil (nível 8, 150/1.550 XP) batem com o jogo.
- `.env.local` com `VECTRA_DATA_SOURCE=supabase`: o site mostra os jogadores reais, sem o aviso de demonstração.
- E2E agora herméticos: build próprio em `.next-e2e` com dados de demonstração e sem Supabase, independente do `.env.local` (a troca de fonte tinha derrubado 30 testes).

## Etapa 5: o que foi feito

- **Cliente Open Cloud só leitura** (`src/lib/roblox/open-cloud.ts`), com endpoints da documentação oficial, `x-api-key`, paginação, ritmo próprio, retry com backoff e jitter em 429/5xx/rede, sem retry em 401/403, timeout e erros sem a chave.
- **Conversão do perfil** (`src/lib/roblox/profile.ts`): só campos públicos, histórico do jogo convertido e incoerências corrigidas.
- **Sincronização** (`src/lib/sync`): top N de RankPvP_v1 e RankBots_v1, IDs únicos, perfil e nome de cada um, gravação idempotente em lotes, registro em `sync_runs`.
- **`POST /api/sync`**, protegido por `Authorization: Bearer SYNC_SECRET` (comparação em tempo constante) e com trava contra execuções simultâneas.
- **Migração 4:** estatísticas vitalícias (sem temporada), `sync_upsert_players` (só `service_role`), `sync_runs`, `leaderboard()` sem temporada e `hub_overview()`.
- **`SupabaseProvider`** (`VECTRA_DATA_SOURCE=supabase`): as páginas leem os dados sincronizados, validados com Zod.
- **Interface:** "Ranking geral" no lugar de "Temporada 1"; aviso de lista possivelmente incompleta no Competitivo com dados reais; "visto por último" some quando o jogo não informa.
- **Guia:** [ROBLOX_SETUP.md](ROBLOX_SETUP.md), com a criação da chave, as variáveis, a execução e o roteiro do primeiro teste real.

## Etapa 4: o que foi feito

- **Migrações** (`supabase/migrations/`): `players`, `seasons`, `player_stats` (pvp/bots), `ranked_stats`, `updates` e `admin_roles`, com chaves estrangeiras, restrições, índices e `updated_at` automático.
- **RLS:** dados do jogo com leitura pública e sem escrita pelo site; em `updates`, o público vê só as publicadas e o admin faz o CRUD; `admin_roles` só pode ser lida pela própria pessoa.
- **Ranking no servidor:** função `public.leaderboard()` com ordem estável, busca sem acento e paginação.
- **Login do admin** por link no e-mail (Supabase Auth, PKCE com `token_hash`), sem criar contas e sem revelar quais e-mails existem, com limite de tentativas.
- **`/admin`:** lista de atualizações, criar, editar, publicar/despublicar e remover. Autorização em três camadas: página, Server Action e RLS.
- **`/updates`** pode ler do banco (`VECTRA_CONTENT_SOURCE=supabase`), com cache invalidado ao publicar.
- **Seed** (`supabase/seed.sql`): Temporada 1 e as 4 atualizações como rascunho.
- **Guia de configuração:** [ADMIN_SETUP.md](ADMIN_SETUP.md).

## Verificação (resultados reais, 2026-12-12)

| Comando | Resultado |
|---|---|
| `npm run lint` | 0 problemas |
| `npm run typecheck` | 0 erros |
| `npm run test` | **139/139** (4 arquivos de banco com PGlite, 7 unitários) |
| `npx playwright test` (inclui `next build`) | **83 passaram**, 8 pulados por design (teclado só no desktop, menu só no mobile), 0 falharam |
| Segredos no bundle do cliente | 0 ocorrências (valores reais procurados em 15 arquivos JS do site publicado) |

Testes de banco: esquema, RLS, ranking geral, `hub_overview` e sincronização (gravação, idempotência, atualização, rollback de lote inválido, só `service_role`).

Testes de mutação: etapa 4 (RLS e desempate) e etapa 5 (correção de vitórias, retry em 4xx, deduplicação). Todas as mutações foram detectadas.

### Lighthouse (etapa 7)

Lighthouse 13.8.0, Chrome headless, contra **https://vectra-hub.vercel.app** com dados reais (2026-12-12, antes das correções abaixo). Mobile = perfil padrão (CPU 4× mais lenta, rede 4G simulada); desktop = `--preset=desktop`. Uma execução por página; o desempenho varia alguns pontos entre execuções.

| Página | Desempenho (mobile / desktop) | Acessibilidade | Boas práticas | SEO |
|---|---|---|---|---|
| `/` | 86 / 100 | 100 / 100 | 100 / 100 | 100 / 100 |
| `/leaderboard` | 90 / 100 | 100 / 100 | 100 / 100 | 100 / 100 |
| `/players/[id]` | 85 / 99 | 100 / 100 | 100 / 100 | 90 / 90 |
| `/updates` | 88 / 100 | 100 / 100 | 100 / 100 | 100 / 100 |

- **Desempenho mobile (85–90):** LCP 0,9–2,1 s e CLS 0. O que pesa é o *Total Blocking Time* (~500 ms simulados), quase todo na execução do JavaScript do próprio React/Next (hidratação), não em código do projeto. Não foi otimizado: ganho pequeno para uma mudança grande.
- **SEO 90 no perfil:** a descrição existe, mas o Next 16 a entrega em streaming no `<body>` para navegadores (o título e a descrição dependem do jogador). O Lighthouse só olha o `<head>`. Conferido: para robôs de prévia de link (Facebook, X, WhatsApp) ela vem no `<head>`; o Google executa o JS. Comportamento do framework, aceito.
- **Segunda medição (mobile, depois do deploy de `d4c1600`):** desempenho 97 / 95 / 98 / 87 (home, ranking, perfil, updates), acessibilidade, boas práticas 100 em todas, SEO igual. Nenhuma mudança de desempenho foi feita: a diferença é variação entre execuções.
- **Corrigido:** o nome acessível do logo ("Vectra Hub, página inicial") não começava pelo texto visível, o que atrapalha controle por voz; agora é "VECTRA Hub, página inicial".

### Teclado e leitor de tela

Não houve teste com um leitor de tela de verdade (NVDA/Narrador): o agente não consegue ouvir a saída. No lugar, novos E2E verificam em todas as páginas públicas o que um leitor de tela usa para navegar: um `banner`, um `main` e um `contentinfo`; títulos sem pular nível; todo link e botão com nome; e, no desktop, o Tab percorre a página inteira sem prender o foco, sempre com indicador visível e na tela.

- **Bug real encontrado pelo teste:** o campo de busca do ranking (e os campos do login e do formulário do admin) tiravam o contorno de foco (`focus:outline-none`), deixando só a borda mudar de cor. Agora usam o contorno padrão do site.
- **Pendente:** um teste manual rápido com o NVDA ou o Narrador do Windows, feito por uma pessoa.

## Limitações conhecidas

- Com `VECTRA_DATA_SOURCE=supabase` o site mostra dados reais; com `mock` (padrão do repositório) mostra a demonstração rotulada.
- A sincronização roda 1 vez por dia pelo Vercel Cron (09:00 UTC; o plano Hobby não permite mais que isso). Para atualizar fora desse horário, use `POST /api/sync` com o `SYNC_SECRET`.
- A chave do Roblox Open Cloud vence em 11/01/2027. Depois disso a sincronização falha até ela ser renovada.
- O ranking PvP está vazio no jogo. Por decisão do proprietário (2026-12-12), o site abre em **"Contra bots"** (primeira aba e Top 5 da home), via `DEFAULT_BOARD` em `src/types/vectra.ts`; para voltar ao PvP, basta mudar essa constante.
- O Competitivo cobre só jogadores que estão nos rankings PvP/Bots (o jogo não tem ranking ordenado próprio).
- Avatares aparecem como iniciais (o endpoint oficial de miniatura não estava detalhado na documentação lida).
- A sincronização em uma requisição limita o volume (padrão 50 por ranking). Volumes grandes vão pedir um job fora do request.
- Rotas dinâmicas podem responder HTTP 200 com `noindex` em vez de 404 (ver ARCHITECTURE.md).
- O limite de tentativas do login vale por instância do servidor.
- Os textos de `/updates` ainda **precisam de revisão do proprietário**.
- Falta confirmar se o place `112185920234035` é público.

## Próximos passos

1. **Lançamento (etapa 7):** teste manual rápido com NVDA ou Narrador (feito por uma pessoa).
2. **Portfólio (seção 14 do harness):** prints reais, diagrama da arquitetura, descrição, decisões e uso de IA; decidir a visibilidade do repositório.
3. **Etapa 6:** histórico global e temporadas. Ambos dependem de mudanças no jogo, com aprovação separada.
4. **Proprietário:** confirmar se o place é público, revisar os textos de `/updates` e renovar a chave do Roblox antes de 11/01/2027.

## Portfólio

O [estudo de caso](portfolio/README.md) inclui o diagrama de produção, decisões técnicas, resultados registrados e créditos de IA. O Playwright com Chromium abriu e capturou home, ranking, um perfil acessível pelo ranking e o login administrativo em desktop e celular no site publicado. O conteúdo autenticado do painel ainda precisa de capturas com sessão de administrador. A próxima decisão do proprietário é a visibilidade do repositório.

## Histórico de partidas por jogador

O perfil permite filtrar as partidas recentes por presença de bots e abrir cada entrada para ver placar e estatísticas individuais. A fonte é o histórico público sincronizado do perfil do Roblox, limitado às dez últimas partidas.

## Histórico global de partidas

O código do jogo agora grava um registro público por partida ao encerrar e publica o ID em um índice ordenado por horário. A página `/matches` usa Open Cloud para ler o índice e permite navegar em páginas de dez partidas. A integração não depende do cron do ranking. Os registros globais começam a partir da publicação dessa versão do jogo.

Verificado localmente com lint, typecheck, 140 testes de unidade e banco e os testes Playwright da nova rota em desktop e celular. Os três scripts Luau compilam. Um teste simulado verificou repetição após falha temporária e gravação do registro antes do índice. O navegador também validou placar, participantes e paginação com respostas simuladas do Open Cloud. A aplicação das mudanças no Studio, a publicação e o teste com uma partida real seguem pendentes.
