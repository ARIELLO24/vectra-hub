# Passagem de bastão — Vectra Hub (2026-12-12)

Leia isto primeiro. Depois, se precisar de detalhes: `docs/PROGRESS.md` (o que foi feito e testado),
`docs/DECISIONS.md` (por que foi feito assim), `docs/ARCHITECTURE.md` e o harness `C:\Users\ariel\Downloads\CLAUDE-VECTRA.md` (regras do projeto).

## O que é
Site oficial do jogo VECTRA (Roblox): ranking, perfis de jogadores e atualizações, com painel admin.
Next.js 16 + TypeScript + Tailwind + Supabase + Vitest + Playwright, publicado na Vercel.

## Situação
- **No ar:** https://vectra-hub.vercel.app, com **dados reais** do jogo (hoje são 6 jogadores com pontuação).
- **Repositório:** https://github.com/ARIELLO24/vectra-hub (privado). Branch `master`; último commit `d4c1600`.
- **Sincronização:** automática 1×/dia às 09:00 UTC (Vercel Cron → `/api/sync`).
- **Etapas do harness:** 1–5 e 7 concluídas. A 6 (histórico, temporadas, conquistas) não foi feita.
- **Testes:** 139 unitários/banco + 83 E2E passando; lint e typecheck sem erros.
- **Lighthouse (celular, site no ar, depois das correções):** desempenho 87–98, acessibilidade 100, boas práticas 100, SEO 100 (90 no perfil, por causa do Next).

## O que falta (em ordem)
1. **Portf?lio:** [estudo de caso e capturas](portfolio/README.md) prontos. As capturas do painel interno dependem de uma sess?o administrativa.
2. **Reposit?rio privado** por decis?o do propriet?rio.
3. Teste manual rápido com o **Narrador do Windows** (Ctrl + Win + Enter).
4. **Renovar a chave do Roblox antes de 11/01/2027** (ver `docs/ROBLOX_SETUP.md`), senão o ranking para de atualizar.
5. Etapa 6, que depende de mudanças no jogo (com aprovação do dono).

## Regras que não podem ser quebradas
- **Nunca** ler, mostrar, copiar ou commitar o `.env.local` nem nenhuma chave. Para documentação, não precisa.
- **Todo push no `master` publica o site sozinho.** Só faça commit/push com autorização do dono.
- Nada de migração no banco remoto nem mudança destrutiva sem autorização.
- Rodar antes de commitar código: `npm run lint`, `npm run typecheck`, `npm run test`, `npx playwright test`.
- Dados de demonstração (mock) sempre rotulados; nunca misturar com dados reais.

## Como rodar
```bash
npm install
npm run dev          # http://localhost:3000 (usa o .env.local, se existir)
npm run test         # unitários e banco
npx playwright test  # E2E (build próprio, dados de demonstração)
```
