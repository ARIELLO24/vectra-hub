# Vectra Hub — estudo de caso

O VECTRA é um jogo tático por rodadas no Roblox. O Vectra Hub dá aos jogadores um lugar para consultar o ranking, abrir perfis e acompanhar atualizações fora do jogo. A equipe publica o changelog pelo painel administrativo. [Abrir o Vectra Hub](https://vectra-hub.vercel.app)

## Arquitetura

```mermaid
flowchart LR
    Cron["Vercel Cron · 09:00 UTC"] --> Sync["/api/sync · Next.js na Vercel"]
    Roblox["Roblox Open Cloud · rankings e perfis"] -->|Leitura| Sync
    Sync -->|Grava campos públicos| DB["Supabase · PostgreSQL"]
    DB -->|Ranking, perfis e atualizações| Site["Vectra Hub · Next.js na Vercel"]
    Admin["Painel · Supabase Auth"] -->|Publica atualizações| DB
```

A aplicação usa Next.js 16 com App Router, TypeScript, Tailwind CSS 4 e Zod. O Supabase fornece PostgreSQL e autenticação. A sincronização lê os rankings do Roblox Open Cloud, valida os perfis e grava apenas os campos públicos. O ranking usa estatísticas vitalícias, seguindo as regras do jogo.

O painel usa login por link enviado por e-mail e verifica a permissão de administrador na página, nas ações do servidor e no banco por meio de RLS. O ambiente local pode rodar com dados de demonstração identificados na interface. [Decisões técnicas](../DECISIONS.md)

## Verificação e limitações

A validação registrada na etapa 7 incluiu 139 testes unitários e de banco com Vitest e PGlite, 83 testes E2E com Playwright, lint e checagem de tipos. A etapa também registrou auditorias Lighthouse em celular. [Resultados registrados](../PROGRESS.md)

A sincronização roda uma vez por dia e traz até 50 entradas por ranking. O Competitivo depende dos jogadores presentes nos rankings de bots ou PvP. Os avatares usam iniciais. O histórico global de partidas está no ar, mas só recebe registros depois que a versão do jogo que grava cada partida for publicada. As temporadas e as conquistas dependem de mudanças no jogo.

## Uso de IA e revisão humana

O Claude escreveu a maior parte do código seguindo o documento de regras e etapas do projeto. Ariel definiu as regras, tomou as decisões de produto, conferiu os dados com o jogo e configurou Roblox, Supabase e Vercel. O Codex retomou o projeto pelo handoff, preparou este estudo de caso e capturou o site publicado.

## Capturas do site publicado

Capturas em 1440 × 900 e 390 × 844, com a página inteira. A tela do admin mostra o acesso público ao login.

| Tela | Desktop | Celular |
| --- | --- | --- |
| Home | [Abrir](home-desktop.png) | [Abrir](home-celular.png) |
| Ranking | [Abrir](ranking-desktop.png) | [Abrir](ranking-celular.png) |
| Perfil | [Abrir](perfil-desktop.png) | [Abrir](perfil-celular.png) |
| Login administrativo | [Abrir](admin-desktop.png) | [Abrir](admin-celular.png) |
