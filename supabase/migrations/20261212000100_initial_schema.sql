-- Vectra Hub — esquema inicial.
-- Escrito para PostgreSQL 15+ (Supabase). Testado localmente com PGlite (tests/db).
-- Sem extensões: gen_random_uuid() é nativo desde o PostgreSQL 13.
--
-- Dados de jogadores vêm só do jogo (sincronização futura com service_role). O site nunca escreve neles.
-- Campos privados do perfil do jogo (carteira, inventário, compras, configurações) NÃO têm coluna aqui.

-- ---------------------------------------------------------------------------
-- Utilitário: updated_at automático
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Jogadores
-- ---------------------------------------------------------------------------
create table public.players (
  id             bigint generated always as identity primary key,
  roblox_user_id bigint not null unique check (roblox_user_id > 0),
  display_name   text   not null check (char_length(display_name) between 1 and 50),
  username       text   not null check (char_length(username) between 3 and 20),
  avatar_url     text   check (avatar_url is null or avatar_url like 'https://%'),
  -- XP total (todas as fontes, inclusive missões): define o nível (DataConfig.LevelFromXp).
  xp             bigint not null default 0 check (xp >= 0),
  first_seen_at  timestamptz,
  last_seen_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (last_seen_at is null or first_seen_at is null or last_seen_at >= first_seen_at)
);

create trigger players_updated_at before update on public.players
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Temporadas (espelham PassConfig.SEASONS do jogo)
-- ---------------------------------------------------------------------------
create table public.seasons (
  id         text primary key check (id ~ '^[A-Z0-9]{1,10}$'),
  name       text not null check (char_length(name) between 1 and 60),
  subtitle   text check (subtitle is null or char_length(subtitle) <= 60),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  status     text not null default 'upcoming' check (status in ('upcoming', 'active', 'ended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

-- No máximo uma temporada ativa.
create unique index seasons_one_active on public.seasons (status) where status = 'active';

create trigger seasons_updated_at before update on public.seasons
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Estatísticas por jogador, temporada e tipo de partida (pvp | bots)
-- O jogo separa partidas PvP e com bots (StatBlock pvp/bots, rankPvp/rankBots).
-- ---------------------------------------------------------------------------
create table public.player_stats (
  player_id   bigint not null references public.players (id) on delete cascade,
  season_id   text   not null references public.seasons (id) on delete restrict,
  board       text   not null check (board in ('pvp', 'bots')),
  -- Pontos de ranking = XP de partida daquele tipo (missões não contam).
  points      bigint not null default 0 check (points >= 0),
  matches     integer not null default 0 check (matches >= 0),
  wins        integer not null default 0 check (wins >= 0),
  rounds_won  integer not null default 0 check (rounds_won >= 0),
  kills       integer not null default 0 check (kills >= 0),
  deaths      integer not null default 0 check (deaths >= 0),
  headshots   integer not null default 0 check (headshots >= 0),
  shots       bigint  not null default 0 check (shots >= 0),
  hits        bigint  not null default 0 check (hits >= 0),
  damage      bigint  not null default 0 check (damage >= 0),
  weapon_kills jsonb  not null default '{}'::jsonb check (jsonb_typeof(weapon_kills) = 'object'),
  synced_at   timestamptz not null default now(),
  primary key (player_id, season_id, board),
  check (wins <= matches),
  check (headshots <= kills),
  check (hits <= shots)
);

-- Ordem do ranking (pontos ↓, vitórias ↓) dentro de temporada + tipo.
create index player_stats_leaderboard on public.player_stats (season_id, board, points desc, wins desc);

-- ---------------------------------------------------------------------------
-- Competitivo (RankConfig): pontos de ranque por jogador e temporada
-- ---------------------------------------------------------------------------
create table public.ranked_stats (
  player_id  bigint  not null references public.players (id) on delete cascade,
  season_id  text    not null references public.seasons (id) on delete restrict,
  points     integer not null default 0 check (points >= 0),
  peak       integer not null default 0 check (peak >= 0),
  matches    integer not null default 0 check (matches >= 0),
  wins       integer not null default 0 check (wins >= 0),
  losses     integer not null default 0 check (losses >= 0),
  synced_at  timestamptz not null default now(),
  primary key (player_id, season_id),
  check (wins + losses <= matches),
  check (peak >= points)
);

create index ranked_stats_leaderboard on public.ranked_stats (season_id, points desc, wins desc);

-- ---------------------------------------------------------------------------
-- Atualizações (changelog/anúncios), editadas no /admin
-- ---------------------------------------------------------------------------
create table public.updates (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique
               check (char_length(slug) <= 80 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title        text not null check (char_length(title) between 3 and 120),
  summary      text not null check (char_length(summary) between 10 and 280),
  -- Parágrafos separados por linha em branco. Texto puro (nada de HTML).
  body         text not null check (char_length(body) between 1 and 20000),
  tag          text not null check (tag in ('Mapa', 'Armas', 'Sistema', 'Temporada')),
  status       text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- Publicado ⇔ tem data de publicação.
  check ((status = 'published') = (published_at is not null))
);

create index updates_published on public.updates (published_at desc, slug) where status = 'published';

create trigger updates_updated_at before update on public.updates
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Administradores: identidade autenticada (auth.users) com permissão no /admin
-- Linhas são criadas manualmente pelo proprietário (docs/ADMIN_SETUP.md), nunca pelo site.
-- ---------------------------------------------------------------------------
create table public.admin_roles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null default 'admin' check (role in ('admin')),
  note       text check (note is null or char_length(note) <= 200),
  granted_at timestamptz not null default now()
);
