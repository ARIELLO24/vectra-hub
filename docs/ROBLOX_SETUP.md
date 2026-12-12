# Integração com o jogo (Roblox Open Cloud)

## Histórico global de partidas

A página `/matches` lê as partidas diretamente do Roblox em páginas de até dez registros, com cache de minutos no servidor. O jogo primeiro grava o resultado em `PublicMatches_v1` e só então publica o ID e o horário em `PublicMatchIndex_v1` (OrderedDataStore no escopo `global`). O registro guarda os participantes humanos presentes ao encerrar a partida, placar e estatísticas públicas. Os registros começam quando a versão do jogo com essa gravação entrar em produção. O histórico individual anterior à mudança permanece disponível no perfil.

Se a chave existente estiver restrita por DataStore, inclua leitura de `PublicMatches_v1` e do índice `PublicMatchIndex_v1` nas permissões da experiência. Use a chave de leitura já configurada no servidor da Vercel. A execução no Studio não grava no DataStore do jogo publicado.

> **Estado:** implementada e testada com respostas simuladas no formato da documentação oficial.
> **Ainda não foi testada contra o jogo real.** Pelo harness, a integração só é dada como concluída depois
> de um teste autorizado com a fonte real.

## O que a sincronização faz

```text
RankPvP_v1 ─┐  (OrderedDataStore, escopo "global", top N por valor)
RankBots_v1 ─┴─► IDs únicos (chave u_{userId}) ─► PlayerProfiles_v1/u_{id} ─► campos públicos ─► sync_upsert_players
                                                 /cloud/v2/users/{id} (nome)
```

- **Lê só o que é público.** Carteira, inventário, compras, configurações, missões e a trava de sessão do perfil são ignorados (`src/lib/roblox/profile.ts`, com teste).
- **Idempotente:** rodar duas vezes deixa o banco no mesmo estado. Um lote inválido é desfeito inteiro.
- **Não altera nada no jogo.** A chave é só de leitura.
- **Limitação aceita:** o Competitivo não tem ranking ordenado no jogo, então só cobre jogadores que aparecem nos rankings PvP e Bots. O site avisa isso na aba.

## 1. Criar a API key (feito pelo proprietário)

No [Creator Dashboard](https://create.roblox.com/dashboard/credentials), em **Open Cloud → API Keys → Create API Key**:

| Configuração | Valor |
|---|---|
| Experiência | VECTRA (universe `10777901150`) |
| Permissão | `universe-datastores.objects:read`, restrita ao data store `PlayerProfiles_v1` se o painel permitir |
| Permissão | `universe.ordered-data-store.scope.entry:read` |
| Users | leitura de usuário, para nome e nome de exibição |
| IPs permitidos | o IP/CIDR do servidor que roda a sincronização, se for fixo |
| Expiração | defina uma data (a chave também expira após 60 dias sem uso) |

Não dê permissões de escrita (`create`, `update`, `delete`, `write`). O site não precisa delas.

Os nomes das permissões foram conferidos na documentação oficial em 2026-12-13 (create.roblox.com/docs/cloud). Se o painel mostrar nomes diferentes, siga o painel e me avise para atualizar este guia.

## 2. Variáveis (só no servidor)

```bash
ROBLOX_OPEN_CLOUD_API_KEY=<a chave>              # nunca no chat, nunca no Git
ROBLOX_UNIVERSE_ID=10777901150
SUPABASE_SERVICE_ROLE_KEY=<service role do Supabase>
SYNC_SECRET=<32+ caracteres aleatórios>          # ex.: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
SYNC_TOP_PER_BOARD=50                            # jogadores lidos do topo de cada ranking (máx. 1000)
SYNC_MAX_REQUESTS_PER_MINUTE=120                 # ritmo próprio, abaixo do orçamento do jogo
VECTRA_DATA_SOURCE=supabase                      # o site passa a mostrar os dados reais
```

Também é preciso ter o Supabase configurado e as migrações aplicadas (ver [ADMIN_SETUP.md](ADMIN_SETUP.md)).

## 3. Rodar a sincronização

```bash
curl -X POST https://<site>/api/sync -H "Authorization: Bearer $SYNC_SECRET"
```

Respostas possíveis:
- `200` com o resumo (`listed`, `unique`, `synced`, `skipped`, `failed`, `status`);
- `502` se nada foi gravado;
- `401` com segredo errado;
- `409` se já há uma execução em andamento;
- `503` se falta configuração.

Cada execução também fica registrada em `public.sync_runs` (só contagens, sem dados pessoais).

**Quanto demora:** cerca de `2 × jogadores únicos + 2` requisições. Com o padrão (50 por ranking, até 100 únicos, 120 req/min), leva por volta de 1 a 2 minutos. A rota permite até 300 s.

**Orçamento do jogo:** a documentação diz que a leitura via Open Cloud divide a mesma cota dos servidores do jogo (300 + 40 × jogadores online por minuto). Mantenha `SYNC_MAX_REQUESTS_PER_MINUTE` bem abaixo disso.

## 4. Agendar (quando houver hospedagem)

Qualquer agendador que faça o `POST` com o cabeçalho serve: GitHub Actions (`schedule`), Vercel Cron ou cron no servidor. Para começar, a cada 30 a 60 minutos basta: o jogo só atualiza o próprio top a cada 120 s.

## 5. Primeiro teste real (precisa de autorização)

1. Com a chave e o Supabase configurados, rode a sincronização uma vez com `SYNC_TOP_PER_BOARD=5`.
2. Confira o resumo, a tabela `sync_runs` e algumas linhas de `players`, `player_stats` e `ranked_stats`.
3. Compare 2 ou 3 jogadores com o que aparece dentro do jogo (ranking e tela CARREIRA).
4. Só então aumente `SYNC_TOP_PER_BOARD`, ligue `VECTRA_DATA_SOURCE=supabase` e registre o resultado em `docs/PROGRESS.md`.
