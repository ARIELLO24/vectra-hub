# Arquitetura — Vectra Hub

## Visão geral

```text
Jogo VECTRA (Roblox)            Vectra Hub (Next.js 16, App Router)
─────────────────────           ──────────────────────────────────────────────
DataStores do jogo  ──(etapa 5: Open Cloud, só servidor)──┐
  PlayerProfiles_v1                                        │
  RankPvP_v1 / RankBots_v1                                 ▼
                                   VectraDataProvider (src/lib/data/provider.ts)
                                     ├─ MockProvider (fixtures determinísticas)  ← ativo
                                     └─ SupabaseProvider (dados sincronizados)   ← pronto, sem dados reais ainda
                                              │
                                   queries.ts ("use cache" + cacheLife)
                                              │
                    ┌─────────────────────────┼──────────────────────────┐
              Server Components          Route Handlers             Conteúdo estático
          (/, /leaderboard, /players)  (/api/leaderboard,          (src/content: updates,
                                         /api/players/[id])         temporada, modos)
```

## Camadas

| Camada | Pasta | Responsabilidade |
|---|---|---|
| Apresentação | `src/app`, `src/components`, `src/features/*/components` | Páginas, layout, componentes. Server Components por padrão; client só em `nav-links`, `mobile-menu` e `error.tsx`. |
| Domínio | `src/features/leaderboard/ranking.ts`, `src/features/players/derived.ts`, `src/lib/game/rules.ts` | Ordenação, busca, paginação, estatísticas derivadas, regras espelhadas do jogo. Funções puras com testes. |
| Acesso a dados | `src/lib/data` | Contrato `VectraDataProvider`, seleção da fonte por env, cache. Marcado com `server-only`. |
| Validação | `src/lib/validation`, `src/lib/env.ts` | Zod para searchParams, IDs e variáveis de ambiente. |
| Tipos | `src/types/vectra.ts` | Tipos públicos. Só campos que podem ser exibidos. |

## Renderização (Cache Components)

O projeto usa `cacheComponents: true` (padrão do Next 16). Na prática:

- `/`, `/updates` e `/updates/[slug]` são pré-renderizados. Os números da home revalidam a cada minuto.
- `/leaderboard` e `/players/[id]` geram um shell estático. A parte que lê `searchParams`/`params` fica dentro de `<Suspense>` e é transmitida em streaming.
- `usePathname` (estado ativo do menu) também fica em `<Suspense>`, com um fallback estático.
- Limitação conhecida: a resposta pode começar com `200` antes de o `notFound()` ser transmitido. Um perfil ou slug inexistente mostra a tela de "não encontrado" com `<meta name="robots" content="noindex">`, mas o status HTTP pode ser `200` (às vezes vem `404`, conforme o timing). Se for preciso garantir `404`, a checagem tem de acontecer antes do streaming (por exemplo, em `proxy.ts`). As APIs `/api/*` devolvem `400`/`404` corretos.

## Dados públicos e privacidade

O perfil do jogo (`DataConfig.Profile`) contém carteira, inventário, compras/recibos, configurações, missões e trava de sessão. **Nada disso entra no site.** `PublicPlayer` é uma lista explícita de campos públicos: estatísticas, XP, ranque, histórico das últimas 10 partidas, nome e avatar. Há testes unitários e E2E que garantem que esses campos não aparecem.

## Banco de dados (etapa 4)

Migrações em `supabase/migrations/`, testadas localmente com PGlite (PostgreSQL em WebAssembly) em `tests/db`. O banco de produ??o no Supabase serve os dados sincronizados e as atualiza??es.

| Tabela | Conteúdo | Quem escreve |
|---|---|---|
| `players` | id do Roblox, nome, @usuário, avatar, XP total | sincronização (`service_role`) |
| `seasons` | temporadas do passe (no máximo uma ativa); não separam estatísticas | SQL |
| `player_stats` | estatísticas **vitalícias** por jogador × tipo (`pvp`, `bots`), pontos = XP de partida | sincronização |
| `ranked_stats` | pontos do Competitivo por jogador (vitalício) | sincronização |
| `sync_runs` | registro das execuções (só contagens) | sincronização |
| `updates` | changelog com estado `draft`/`published` | admin, via `/admin` |
| `admin_roles` | quem é admin (`auth.users`) | só o proprietário, via SQL |

- **RLS:** os dados do jogo têm leitura pública e nenhuma escrita pelo site. Em `updates`, o público vê só as publicadas; o admin vê e edita tudo. Em `admin_roles`, cada usuário vê só a própria linha e ninguém escreve pelo site. A autorização usa `private.is_admin()` (`security definer`, `search_path` vazio, schema não exposto).
- **Ranking geral:** `public.leaderboard(board, query, limit, offset)`, com `security invoker`. Faz ordenação estável, calcula a posição antes da busca, busca sem acento (`%`/`_` são texto literal) e limita a página a 100.
- **Adiado de propósito** (sem fonte de dados hoje): `matches`/`match_participants`, porque o jogo não gera ID de partida nem registro global, e `achievements`. Entram na etapa 6.

## Painel administrativo (etapa 4)

```text
/admin/login ──(Server Action sendMagicLink: Zod + limite de tentativas + shouldCreateUser:false)──► Supabase Auth
e-mail ──► /auth/confirm (verifyOtp token_hash) ──► cookie de sessão ──► /admin
/admin/* ──► AdminGate (connection + getClaims + admin_roles) ──► páginas
Server Actions ──► requireAdmin() + Zod ──► Supabase (RLS confere de novo) ──► updateTag("updates")
```

- **Três barreiras independentes:** a página (`AdminGate`), a ação (`requireAdmin`) e o banco (RLS). Esconder botão não é autorização.
- O `src/proxy.ts` só renova a sessão (padrão do `@supabase/ssr`). Ele não autoriza nada.
- Sem Supabase configurado, o painel falha fechado: mostra "não configurado", sem formulários.
- `/updates` lê do arquivo (`VECTRA_CONTENT_SOURCE=file`, padrão) ou do banco (`supabase`). Se o banco falhar, aparece estado de erro; nunca há fallback silencioso para o arquivo.
- Configuração passo a passo: [ADMIN_SETUP.md](ADMIN_SETUP.md).

## Integração Roblox (etapa 5)

**Implementada; não testada contra o jogo real.** Guia de configuração: [ROBLOX_SETUP.md](ROBLOX_SETUP.md).

Fatos verificados no repositório do jogo:
- Place ID `112185920234035` (link público), Universe ID `10777901150` (APIs Open Cloud).
- `PlayerProfiles_v1`, chave `u_{userId}`, valor `{ data = Profile, lock }`.
- `RankPvP_v1` e `RankBots_v1` são OrderedDataStores no escopo `global`, chave `u_{userId}`, valor = pontos.
- **As estatísticas são vitalícias**: só o passe zera por temporada. Por decisão do proprietário, o site mostra o ranking geral.
- Não há ranking ordenado do Competitivo nem registro global de partidas.

Fluxo:

```text
agendador ──POST /api/sync (Bearer SYNC_SECRET)──► runSync
  Open Cloud (x-api-key, só leitura, ritmo limitado, retry 429/5xx com backoff+jitter, timeout)
    ├─ rankings RankPvP_v1 / RankBots_v1 (top N, paginado) ─► IDs únicos
    ├─ PlayerProfiles_v1/u_{id} ─► profileToPayload (Zod; só campos públicos; corrige incoerências)
    └─ /cloud/v2/users/{id} ─► nome e nome de exibição
  ─► sync_upsert_players (service_role, idempotente, lotes de 50) ─► sync_runs
  ─► revalidateTag("players") ─► SupabaseProvider (anon + RLS) ─► páginas
```

- **Isolamento de segredos:** a chave do Open Cloud, a `service_role` e o `SYNC_SECRET` existem só no servidor. A verificação do bundle do cliente confirma zero ocorrências.
- **Falhas:** sem acesso aos rankings, a execução falha inteira (`failed`). Erro em um jogador não impede os outros (`partial`). Perfil irreconhecível é pulado (`skipped`).
- **Mock × real:** `VECTRA_DATA_SOURCE` escolhe uma fonte. Não há fallback entre elas. Com dados reais, o aviso de demonstração some.
- **Avatares:** iniciais por enquanto. O endpoint oficial de miniatura não está detalhado na documentação lida.
