-- Vectra Hub — estatísticas vitalícias + sincronização com o jogo.
--
-- Decisão do proprietário (2026-12-13): o jogo guarda estatísticas VITALÍCIAS (partidas, vitórias,
-- XP de ranking, pontos do Competitivo não zeram por temporada; só o passe zera). O site mostra o
-- ranking geral, igual ao jogo. Por isso as estatísticas deixam de ser por temporada.
-- (Seguro: as migrações anteriores nunca foram aplicadas em banco remoto; as tabelas estão vazias.)

-- ---------------------------------------------------------------------------
-- player_stats / ranked_stats sem temporada
-- ---------------------------------------------------------------------------
drop index if exists public.player_stats_leaderboard;
drop index if exists public.ranked_stats_leaderboard;

alter table public.player_stats drop constraint player_stats_pkey;
alter table public.player_stats drop column season_id;
alter table public.player_stats add primary key (player_id, board);
create index player_stats_leaderboard on public.player_stats (board, points desc, wins desc);

alter table public.ranked_stats drop constraint ranked_stats_pkey;
alter table public.ranked_stats drop column season_id;
alter table public.ranked_stats add primary key (player_id);
create index ranked_stats_leaderboard on public.ranked_stats (points desc, wins desc);

-- ---------------------------------------------------------------------------
-- players: histórico recente público e metadados da sincronização
-- ---------------------------------------------------------------------------
alter table public.players
  -- Últimas partidas (o jogo guarda até 10: DataConfig.HISTORY_MAX), já no formato público do site.
  add column recent_matches jsonb not null default '[]'::jsonb
    check (jsonb_typeof(recent_matches) = 'array' and jsonb_array_length(recent_matches) <= 10),
  -- revisionId da entrada no DataStore lida na última sincronização (auditoria).
  add column profile_revision text check (profile_revision is null or char_length(profile_revision) <= 100),
  add column synced_at timestamptz;

-- ---------------------------------------------------------------------------
-- Registro das execuções da sincronização (sem dados pessoais; só contagens e status)
-- ---------------------------------------------------------------------------
create table public.sync_runs (
  id          bigint generated always as identity primary key,
  started_at  timestamptz not null,
  finished_at timestamptz not null,
  status      text not null check (status in ('ok', 'partial', 'failed')),
  listed      integer not null default 0 check (listed >= 0),
  synced      integer not null default 0 check (synced >= 0),
  skipped     integer not null default 0 check (skipped >= 0),
  failed      integer not null default 0 check (failed >= 0),
  message     text check (message is null or char_length(message) <= 500)
);

alter table public.sync_runs enable row level security;
revoke all on public.sync_runs from anon, authenticated;
-- Sem políticas: só service_role (que ignora RLS) lê e escreve.

-- ---------------------------------------------------------------------------
-- Gravação idempotente vinda da sincronização (só service_role)
-- payload: array de jogadores já validados e sem campos privados (src/lib/roblox/profile.ts).
-- Rodar duas vezes com o mesmo payload produz o mesmo estado.
-- ---------------------------------------------------------------------------
create or replace function public.sync_upsert_players(payload jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  item      jsonb;
  pid       bigint;
  v_board   text;
  stats     jsonb;
  processed integer := 0;
begin
  if jsonb_typeof(payload) <> 'array' then
    raise exception 'payload precisa ser um array';
  end if;
  if jsonb_array_length(payload) > 500 then
    raise exception 'no máximo 500 jogadores por chamada';
  end if;

  for item in select value from jsonb_array_elements(payload) loop
    insert into public.players as p (
      roblox_user_id, display_name, username, avatar_url, xp,
      first_seen_at, last_seen_at, recent_matches, profile_revision, synced_at
    ) values (
      (item->>'roblox_user_id')::bigint,
      item->>'display_name',
      item->>'username',
      null,
      (item->>'xp')::bigint,
      (item->>'first_seen_at')::timestamptz,
      (item->>'last_seen_at')::timestamptz,
      coalesce(item->'recent_matches', '[]'::jsonb),
      item->>'profile_revision',
      now()
    )
    on conflict (roblox_user_id) do update set
      display_name     = excluded.display_name,
      username         = excluded.username,
      xp               = excluded.xp,
      first_seen_at    = excluded.first_seen_at,
      last_seen_at     = excluded.last_seen_at,
      recent_matches   = excluded.recent_matches,
      profile_revision = excluded.profile_revision,
      synced_at        = excluded.synced_at
    returning p.id into pid;

    foreach v_board in array array['pvp', 'bots'] loop
      stats := item->v_board;
      insert into public.player_stats as s (
        player_id, board, points, matches, wins, rounds_won, kills, deaths,
        headshots, shots, hits, damage, weapon_kills, synced_at
      ) values (
        pid, v_board,
        (stats->>'points')::bigint, (stats->>'matches')::integer, (stats->>'wins')::integer,
        (stats->>'rounds_won')::integer, (stats->>'kills')::integer, (stats->>'deaths')::integer,
        (stats->>'headshots')::integer, (stats->>'shots')::bigint, (stats->>'hits')::bigint,
        (stats->>'damage')::bigint, coalesce(stats->'weapon_kills', '{}'::jsonb), now()
      )
      on conflict (player_id, board) do update set
        points = excluded.points, matches = excluded.matches, wins = excluded.wins,
        rounds_won = excluded.rounds_won, kills = excluded.kills, deaths = excluded.deaths,
        headshots = excluded.headshots, shots = excluded.shots, hits = excluded.hits,
        damage = excluded.damage, weapon_kills = excluded.weapon_kills, synced_at = excluded.synced_at;
    end loop;

    stats := item->'ranked';
    insert into public.ranked_stats as r (player_id, points, peak, matches, wins, losses, synced_at)
    values (
      pid, (stats->>'points')::integer, (stats->>'peak')::integer, (stats->>'matches')::integer,
      (stats->>'wins')::integer, (stats->>'losses')::integer, now()
    )
    on conflict (player_id) do update set
      points = excluded.points, peak = excluded.peak, matches = excluded.matches,
      wins = excluded.wins, losses = excluded.losses, synced_at = excluded.synced_at;

    processed := processed + 1;
  end loop;

  return processed;
end;
$$;

revoke all on function public.sync_upsert_players(jsonb) from public, anon, authenticated;
grant execute on function public.sync_upsert_players(jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- Ranking geral (sem temporada). Substitui a versão com p_season.
-- ---------------------------------------------------------------------------
drop function if exists public.leaderboard(text, text, text, integer, integer);

create or replace function public.leaderboard(
  p_board  text,
  p_query  text default '',
  p_limit  integer default 20,
  p_offset integer default 0
)
returns table (
  "position"     bigint,
  roblox_user_id bigint,
  display_name   text,
  username       text,
  avatar_url     text,
  score          bigint,
  matches        bigint,
  wins           bigint,
  xp             bigint,
  total_count    bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with source as (
    select p.roblox_user_id, p.display_name, p.username, p.avatar_url, p.xp,
           s.points::bigint as score, s.matches::bigint as matches, s.wins::bigint as wins
      from public.player_stats s
      join public.players p on p.id = s.player_id
     where p_board in ('pvp', 'bots') and s.board = p_board and s.matches > 0
    union all
    select p.roblox_user_id, p.display_name, p.username, p.avatar_url, p.xp,
           r.points::bigint, r.matches::bigint, r.wins::bigint
      from public.ranked_stats r
      join public.players p on p.id = r.player_id
     where p_board = 'ranked' and r.matches > 0
  ),
  ranked as (
    select source.*,
           row_number() over (order by score desc, wins desc, roblox_user_id asc) as "position"
      from source
  ),
  needle as (
    select private.normalize_search(btrim(left(coalesce(p_query, ''), 40))) as q
  ),
  filtered as (
    select ranked.*
      from ranked, needle
     where needle.q = ''
        or strpos(private.normalize_search(ranked.display_name), needle.q) > 0
        or strpos(private.normalize_search(ranked.username), needle.q) > 0
  )
  select f."position", f.roblox_user_id, f.display_name, f.username, f.avatar_url,
         f.score, f.matches, f.wins, f.xp, count(*) over () as total_count
    from filtered f
   order by f."position"
   limit least(greatest(coalesce(p_limit, 20), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

revoke all on function public.leaderboard(text, text, integer, integer) from public;
grant execute on function public.leaderboard(text, text, integer, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Números da home
-- ---------------------------------------------------------------------------
create or replace function public.hub_overview()
returns table (ranked_players bigint, match_participations bigint, total_kills bigint, updated_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    (select count(distinct s.player_id) from public.player_stats s where s.matches > 0),
    coalesce((select sum(s.matches) from public.player_stats s), 0)::bigint,
    coalesce((select sum(s.kills) from public.player_stats s), 0)::bigint,
    (select max(p.synced_at) from public.players p);
$$;

revoke all on function public.hub_overview() from public;
grant execute on function public.hub_overview() to anon, authenticated;
