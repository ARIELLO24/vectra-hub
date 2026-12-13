# Vectra Hub

**No ar:** https://vectra-hub.vercel.app

Site oficial do **VECTRA**, FPS tático por rodadas no Roblox: ranking, perfis de jogadores e atualizações.

> **Estado:** no ar com **dados reais do jogo**. Ranking e perfis vêm do Roblox (Open Cloud) e são sincronizados
> para o Supabase uma vez por dia (Vercel Cron, 09:00 UTC); a integração foi testada com a fonte real.
> As atualizações são publicadas pelo painel `/admin`. Rodando localmente sem configuração, o site usa
> dados de demonstração, rotulados assim na interface.

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript estrito · Tailwind CSS 4 · Zod · Supabase (PostgreSQL + Auth) · Vitest · PGlite · Playwright.

## Rodando localmente

Requisitos: Node.js 22+ e npm.

```bash
npm install
cp .env.example .env.local   # opcional: os padrões já usam o mock
npm run dev                  # http://localhost:3000
```

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm start` | Build e servidor de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | Gera os tipos de rota e roda `tsc --noEmit` |
| `npm run test` | Testes unitários e de banco (Vitest + PGlite: migrações, RLS e ranking, sem Docker) |
| `npm run test:e2e` | Testes E2E (Playwright). Gera um build próprio e isolado em `.next-e2e` (dados de demonstração, sem Supabase, independente do `.env.local`) e sobe dois servidores (3100 normal, 3101 com erro simulado). Na primeira vez: `npx playwright install chromium` |
| `npm run check` | lint + typecheck + unitários + build |

## Configuração

Veja `.env.example`. Principais variáveis:

- `VECTRA_DATA_SOURCE`: `mock` (padrão, demonstração) ou `supabase` (dados do jogo sincronizados). Nunca há fallback entre as duas.
- `VECTRA_MOCK_SCENARIO`: `normal`, `empty` ou `error`, para ver os estados vazio e de erro.
- `NEXT_PUBLIC_SITE_URL`: URL pública, usada nos metadados e no link de login.
- `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` (só servidor, lidas em tempo de execução): ativam o banco e o `/admin`. Vazias, o painel mostra "não configurado". Passo a passo em [docs/ADMIN_SETUP.md](docs/ADMIN_SETUP.md).
- `VECTRA_CONTENT_SOURCE`: `file` (padrão) ou `supabase`, para as atualizações.

Segredos (como a chave do Roblox Open Cloud) ficam **só** em `.env.local` ou nas variáveis do servidor de deploy, sem prefixo `NEXT_PUBLIC_`.

## Estrutura

```text
src/
  app/                 rotas (/, /leaderboard, /players/[id], /matches, /updates, /api/*)
  components/ui/       primitivos (botões, estados, títulos)
  components/vectra/   identidade (header, footer, avatar, elo, aviso de demo)
  features/            lógica e componentes por domínio (leaderboard, players, updates, home)
  lib/data/            contrato do provedor, mock, consultas com cache
  lib/game/rules.ts    regras espelhadas do jogo (nível, elos, XP)
  lib/validation/      schemas Zod
  content/             conteúdo editorial (temporada, modos, atualizações)
  mocks/fixtures.ts    gerador determinístico de dados de demonstração
  features/admin/      painel: Server Actions, gate de acesso, formulários
  lib/auth, lib/supabase  sessão, autorização e clientes Supabase
  lib/roblox           cliente Open Cloud (só leitura) e conversão do perfil do jogo
  lib/sync             sincronização jogo → banco (POST /api/sync)
  proxy.ts             renovação da sessão nas rotas /admin e /auth
supabase/migrations    esquema, RLS e função de ranking (SQL versionado)
supabase/seed.sql      temporada e atualizações iniciais (rascunho)
tests/unit, tests/db, tests/e2e
docs/                  ARCHITECTURE, DECISIONS, PROGRESS, ADMIN_SETUP, ROBLOX_SETUP
```

## Editando conteúdo

- **Atualizações:** pelo `/admin` quando o Supabase estiver configurado; senão, em `src/content/updates.ts` (`published: false` esconde uma atualização).
- **Temporada e modos:** `src/content/site.ts`.
- **Cor de destaque:** `--accent` em `src/app/globals.css`.

## Limitações

- O ranking PvP fica vazio enquanto ninguém joga PvP. O Competitivo só inclui quem aparece nos rankings de bots ou PvP, porque o jogo não tem ranking competitivo próprio.
- Os avatares aparecem como iniciais.
- A sincronização traz os 50 primeiros de cada ranking, uma vez por dia (limite do plano gratuito da Vercel).
- A chave do Roblox Open Cloud vence em 11/01/2027 e precisa ser renovada antes disso ([docs/ROBLOX_SETUP.md](docs/ROBLOX_SETUP.md)).
- O histórico global de partidas (`/matches`) está no ar, mas vazio: os registros começam quando for publicada a versão do jogo que grava cada partida, que ainda precisa ser testada numa partida real.
- Ainda não há temporadas nem conquistas (dependem de mudanças no jogo).

Lista completa em [docs/PROGRESS.md](docs/PROGRESS.md#limitações-conhecidas).

## Créditos

Jogo e artes: equipe VECTRA. Roblox é uma marca da Roblox Corporation; este projeto não tem vínculo com ela.

## Portfólio

O [estudo de caso](docs/portfolio/README.md) reúne o diagrama da integração Roblox → Supabase → Vectra Hub, as decisões do projeto, os resultados de testes, os créditos de IA e as capturas do site publicado.
