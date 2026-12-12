# Progresso — Vectra Hub

## Estado atual (2026-12-12)

| Etapa | Estado |
|---|---|
| 1. Fundação | concluída |
| 2. MVP com dados de demonstração | concluída |
| 3. (roadmap do harness: MVP de páginas) | concluída junto com a 2 |
| 4. Backend: migrações, consultas, admin, testes | **concluída localmente.** Nada aplicado em banco remoto |
| 5. Integração Roblox | não iniciada |

- Repositório: https://github.com/ARIELLO24/vectra-hub (**privado**). Commit inicial `71fe47d`, autorizado pelo proprietário.
- **Sem deploy.** O site não está publicado em lugar nenhum.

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
| `npm run test` | **97/97** (7 arquivos: 3 de banco com PGlite, 4 unitários) |
| `npm run build` | sucesso; `/admin` e `/admin/updates/*` renderizados por requisição |
| `npx playwright test` | **57 passaram**, 2 pulados por design, 0 falharam |
| Variáveis de servidor no bundle do cliente (`grep` em `.next/static`) | 0 ocorrências |

Testes de banco: 8 de esquema, 11 de RLS (visitante, logado sem permissão, admin, service_role) e 6 de ranking.

Teste de mutação: quebrar a política de leitura derruba 3 testes; tirar o desempate por vitórias derruba os testes de ranking, no SQL e no TypeScript.

### O que NÃO foi verificado

- **Nada rodou contra um Supabase real.** O login por e-mail, o `verifyOtp`, os cookies de sessão e as Server Actions com usuário logado não foram exercitados de ponta a ponta. Sem projeto Supabase, os E2E cobrem só o estado "não configurado".
- Diferenças entre o PostgreSQL 19 (PGlite) e a versão do Supabase só aparecem na primeira aplicação real.
- Lighthouse e leitor de tela continuam não medidos.

## Limitações conhecidas

- Todos os jogadores e estatísticas do site continuam fictícios e rotulados. As tabelas do jogo existem, mas nada as alimenta até a etapa 5.
- Rotas dinâmicas podem responder HTTP 200 com `noindex` em vez de 404 (ver ARCHITECTURE.md).
- O limite de tentativas do login vale por instância do servidor.
- `NEXT_PUBLIC_SUPABASE_*` entram no build: defina-as antes de `npm run build`.
- Os textos de `/updates` ainda **precisam de revisão do proprietário**.
- Falta confirmar se o place `112185920234035` é público.

## Próximos passos

1. **Proprietário:** decidir quando criar o projeto Supabase e autorizar a aplicação das migrações (ver ADMIN_SETUP.md). Depois disso, testar o login e o CRUD de ponta a ponta.
2. **Etapa 5:** confirmar os endpoints Open Cloud na documentação oficial, criar uma chave só leitura (feita pelo proprietário, em `.env.local`) e implementar a sincronização idempotente com `service_role` para `players`, `player_stats` e `ranked_stats`, além do provedor de dados que lê do banco.
3. Revisar os textos de `/updates`, decidir a visibilidade do repositório e escolher onde publicar o site.
