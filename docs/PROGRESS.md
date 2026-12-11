# Progresso — Vectra Hub

## Estado atual (2026-12-11)

Etapas 1 (fundação) e 2 (MVP com dados de demonstração) **concluídas e verificadas localmente**.

- Código versionado em Git: commit inicial `71fe47d` no branch `master`, autorizado pelo proprietário.
- Repositório no GitHub: https://github.com/ARIELLO24/vectra-hub (**privado**), criado e enviado com autorização do proprietário em 2026-12-11.
- **Sem deploy:** o site não está publicado em nenhum lugar.

### Feito

- Scaffold Next.js 16.5.1 (App Router, TypeScript estrito, Tailwind 4, Cache Components), Zod 4, Vitest 5, Playwright 1.66.
- Design tokens (grafite + laranja configurável em `--accent`), layout, cabeçalho, menu mobile acessível, rodapé, skip link e aviso fixo "Dados de demonstração".
- Páginas: `/` (hero, números, top 5, modos, novidades, CTA), `/leaderboard` (3 abas, busca, paginação), `/players/[id]` (nível, PvP × bots, competitivo, armas, últimas 10 partidas), `/updates` e `/updates/[slug]`.
- Estados de carregamento (skeleton via Suspense), vazio, erro (`error.tsx` com "Tentar de novo") e não encontrado.
- API de leitura: `GET /api/leaderboard` e `GET /api/players/[id]`.
- Contrato `VectraDataProvider` + `MockProvider` com cenários `normal`, `empty` e `error`.
- Regras do jogo espelhadas e testadas (nível, elos, XP).
- Cabeçalhos de segurança; nenhuma variável de servidor no bundle do cliente (verificado com `grep` em `.next/static`: 0 ocorrências).

### Verificação (resultados reais desta sessão)

| Comando | Resultado |
|---|---|
| `npm run lint` | 0 problemas |
| `npm run typecheck` | 0 erros |
| `npm run test` (Vitest) | 39/39 passaram |
| `npm run build` | sucesso; `/` e `/updates/*` estáticos, `/leaderboard` e `/players/[id]` com prerender parcial |
| `npx playwright test` | 45 passaram, 2 pulados por design (skip link só no desktop, menu mobile só no mobile), 0 falharam |
| `--repeat-each=3` nos testes de "não encontrado" | 18/18 |

Os E2E rodam em 1440 px e 360 px e cobrem: navegação, CTA, abas, busca sem acento, estado vazio, paginação, parâmetros inválidos, perfil, 404 de perfil e de atualização, menu mobile (abrir, Esc, navegar), skip link, `prefers-reduced-motion`, ausência de rolagem horizontal, ausência de erros de console, campos públicos da API e estado de erro (servidor com `VECTRA_MOCK_SCENARIO=error`).

Inspeção visual feita com screenshots em 1440, 768 e 375 px. Ajustes aplicados: números da home em 2 colunas no mobile, paginação compacta no mobile, data das partidas sem corte e alinhamento do placar.

**Não medido:** Lighthouse (não está instalado neste ambiente), leitor de tela real e navegadores além do Chromium.

### Limitações conhecidas

- **Todos os jogadores e estatísticas são fictícios** e aparecem rotulados como demonstração.
- Rotas dinâmicas podem responder HTTP 200 com `noindex` em vez de 404 (ver ARCHITECTURE.md).
- Os textos de `/updates` foram escritos a partir dos commits do jogo e **precisam de revisão do proprietário** antes do deploy.
- O link "Jogar no Roblox" aponta para o place `112185920234035`. **Falta confirmar se o jogo está público.**
- O ranking Competitivo não tem OrderedDataStore no jogo. Com dados reais, ele vai precisar da sincronização com banco.

## Próximos passos

1. Proprietário: revisar os textos de `/updates`, confirmar se o place é público e decidir se o repositório passa a ser público (portfólio) e onde fazer o deploy.
2. Etapa 4: Supabase (migrações `players`, `seasons`, `player_stats`, `updates`, `admin_roles`), RLS e admin protegido no servidor.
3. Etapa 5: confirmar os endpoints Open Cloud na documentação oficial, criar uma chave **só leitura** (feita pelo proprietário, guardada em `.env.local`) e implementar o job de sincronização idempotente.
4. Etapa 6: histórico global e temporadas. O histórico global depende de uma mudança no jogo, com aprovação separada.
