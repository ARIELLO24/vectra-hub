# Progresso — Vectra Hub

## Estado atual (2026-12-13)

| Etapa | Estado |
|---|---|
| 1. Fundação | concluída |
| 2. MVP com dados de demonstração | concluída |
| 3. (roadmap do harness: MVP de páginas) | concluída junto com a 2 |
| 4. Backend: migrações, consultas, admin, testes | **concluída localmente.** Nada aplicado em banco remoto |
| 5. Integração Roblox | **implementada e testada com respostas simuladas.** Não testada com o jogo real (o harness exige teste autorizado com a fonte real para concluir) |

- Repositório: https://github.com/ARIELLO24/vectra-hub (**privado**). Commit inicial `71fe47d`, autorizado pelo proprietário.
- **Sem deploy.** O site não está publicado em lugar nenhum.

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

## Verificação (resultados reais, 2026-12-13)

| Comando | Resultado |
|---|---|
| `npm run lint` | 0 problemas |
| `npm run typecheck` | 0 erros |
| `npm run test` | **135/135** (11 arquivos: 4 de banco com PGlite, 7 unitários) |
| `npm run build` | sucesso |
| `npx playwright test` | **59 passaram**, 2 pulados por design, 0 falharam |
| Segredos no bundle do cliente (`ROBLOX_OPEN_CLOUD_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SYNC_SECRET`, `x-api-key`) | 0 ocorrências |

Testes de banco: esquema, RLS, ranking geral, `hub_overview` e sincronização (gravação, idempotência, atualização, rollback de lote inválido, só `service_role`).

Testes de mutação: etapa 4 (RLS e desempate) e etapa 5 (correção de vitórias, retry em 4xx, deduplicação). Todas as mutações foram detectadas.

### O que NÃO foi verificado

- **Nada rodou contra o Roblox real.** O Open Cloud foi testado com um `fetch` simulado no formato da documentação. O formato real das respostas, os nomes exatos das permissões no painel e o comportamento de limite só vão se confirmar no primeiro teste autorizado.
- **Nada rodou contra um Supabase real.** O login por e-mail, o `verifyOtp`, os cookies de sessão e as Server Actions com usuário logado não foram exercitados de ponta a ponta. Sem projeto Supabase, os E2E cobrem só o estado "não configurado".
- Diferenças entre o PostgreSQL 19 (PGlite) e a versão do Supabase só aparecem na primeira aplicação real.
- Lighthouse e leitor de tela continuam não medidos.

## Limitações conhecidas

- Todos os jogadores e estatísticas do site continuam fictícios e rotulados até haver chave do Open Cloud, Supabase e a primeira sincronização.
- O Competitivo cobre só jogadores que estão nos rankings PvP/Bots (o jogo não tem ranking ordenado próprio).
- Avatares aparecem como iniciais (o endpoint oficial de miniatura não estava detalhado na documentação lida).
- A sincronização em uma requisição limita o volume (padrão 50 por ranking). Volumes grandes vão pedir um job fora do request.
- Rotas dinâmicas podem responder HTTP 200 com `noindex` em vez de 404 (ver ARCHITECTURE.md).
- O limite de tentativas do login vale por instância do servidor.
- `NEXT_PUBLIC_SUPABASE_*` entram no build: defina-as antes de `npm run build`.
- Os textos de `/updates` ainda **precisam de revisão do proprietário**.
- Falta confirmar se o place `112185920234035` é público.

## Próximos passos

1. **Proprietário:** criar o projeto Supabase e autorizar as 4 migrações ([ADMIN_SETUP.md](ADMIN_SETUP.md)); criar a API key só leitura do Open Cloud ([ROBLOX_SETUP.md](ROBLOX_SETUP.md)); guardar tudo em `.env.local`.
2. **Primeiro teste real, com autorização:** sincronizar com `SYNC_TOP_PER_BOARD=5`, comparar 2 ou 3 jogadores com o que aparece no jogo e registrar o resultado aqui. Só então a etapa 5 conta como concluída.
3. **Etapa 6:** histórico global e temporadas. Ambos dependem de mudanças no jogo, com aprovação separada.
4. Revisar os textos de `/updates`, decidir a visibilidade do repositório e escolher onde publicar o site (e o agendador da sincronização).
