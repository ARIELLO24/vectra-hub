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
                                     └─ OpenCloudProvider                        ← não implementado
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

## Integração Roblox (etapa 5, planejada)

Fatos verificados no repositório do jogo:

- Place ID `112185920234035` (link público), Universe ID `10777901150` (APIs Open Cloud).
- `PlayerProfiles_v1`, chave `u_{userId}`, valor `{ data = Profile, lock = ... }`.
- `RankPvP_v1` e `RankBots_v1` (OrderedDataStore, chave por usuário, valor = pontos). O jogo lê o top 10 a cada 120 s.
- **Não existe registro global de partidas.** O histórico fica dentro de cada perfil (`HISTORY_MAX = 10`). Uma página `/matches` global exigiria que o jogo publicasse partidas, o que é uma mudança no jogo que precisa de aprovação separada.
- Não existe ranking ordenado para os pontos do Competitivo. Hoje esse ranking só pode ser montado lendo perfis.

Proposta, a confirmar na documentação oficial (https://create.roblox.com/docs/cloud) antes de implementar:

1. Chave de API Open Cloud **somente leitura**, restrita aos DataStores do universe `10777901150`, guardada em variável de ambiente do servidor.
2. Um job de sincronização (cron) lê os OrderedDataStores e os perfis dos jogadores ranqueados, valida com Zod, descarta campos privados e grava em PostgreSQL (Supabase) de forma idempotente (upsert por `roblox_user_id`).
3. O site lê do banco, nunca do Roblox, durante uma requisição. Isso resolve limites de requisição, busca por nome e paginação além do top.
4. Nome e avatar via APIs públicas de usuários e thumbnails do Roblox, com cache.
5. O `OpenCloudProvider` (ou `DatabaseProvider`) implementa o mesmo `VectraDataProvider`. As páginas não mudam.
