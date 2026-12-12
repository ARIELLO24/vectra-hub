-- Vectra Hub — quem entra no ranking segue a regra do jogo.
--
-- Achado no primeiro teste real (2026-12-12): o ranking contra bots do jogo tinha jogadores com pontos
-- e 0 partidas registradas (XP de migração antiga do perfil, partida abandonada etc.). O jogo lista
-- quem tem pontos (DataService.WriteRank grava só pontos > 0); o site exigia partidas > 0 e os escondia.
-- Agora: pvp/bots → pontos > 0; ranked → partidas > 0. Mesma regra de src/features/leaderboard/ranking.ts.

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
     -- Regra do jogo: DataService.WriteRank só grava pontos > 0 (partidas podem ser 0).
     where p_board in ('pvp', 'bots') and s.board = p_board and s.points > 0
    union all
    select p.roblox_user_id, p.display_name, p.username, p.avatar_url, p.xp,
           r.points::bigint, r.matches::bigint, r.wins::bigint
      from public.ranked_stats r
      join public.players p on p.id = r.player_id
     -- Competitivo não tem ranking no jogo: entra quem jogou (pontos podem chegar a 0).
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


-- Números da home: "jogadores no ranking" usa a mesma regra.
create or replace function public.hub_overview()
returns table (ranked_players bigint, match_participations bigint, total_kills bigint, updated_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    (select count(*) from (
       select s.player_id from public.player_stats s where s.points > 0
       union
       select r.player_id from public.ranked_stats r where r.matches > 0
     ) as ranked),
    coalesce((select sum(s.matches) from public.player_stats s), 0)::bigint,
    coalesce((select sum(s.kills) from public.player_stats s), 0)::bigint,
    (select max(p.synced_at) from public.players p);
$$;
