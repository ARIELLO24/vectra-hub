-- Vectra Hub — ranking calculado no servidor.
-- Mesma regra do front (src/features/leaderboard/ranking.ts), coberta pelos testes de tests/db:
--   * ordem estável: pontos ↓, vitórias ↓, roblox_user_id ↑
--   * só entra quem jogou ao menos uma partida daquele tipo
--   * a posição é calculada ANTES da busca (buscar não muda a colocação)
--   * busca sem acento e sem caixa, por nome de exibição ou @usuário
--   * paginação com limite máximo

-- Normalização para busca (sem depender da extensão unaccent).
create or replace function private.normalize_search(value text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select lower(translate(
    coalesce(value, ''),
    'ÁÀÂÃÄÅáàâãäåÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
    'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn'
  ));
$$;

grant execute on function private.normalize_search(text) to anon, authenticated;

create or replace function public.leaderboard(
  p_board  text,
  p_season text,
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
security invoker  -- respeita o RLS de quem chama
set search_path = ''
as $$
  with source as (
    select p.roblox_user_id, p.display_name, p.username, p.avatar_url, p.xp,
           s.points::bigint as score, s.matches::bigint as matches, s.wins::bigint as wins
      from public.player_stats s
      join public.players p on p.id = s.player_id
     where p_board in ('pvp', 'bots')
       and s.board = p_board and s.season_id = p_season and s.matches > 0
    union all
    select p.roblox_user_id, p.display_name, p.username, p.avatar_url, p.xp,
           r.points::bigint, r.matches::bigint, r.wins::bigint
      from public.ranked_stats r
      join public.players p on p.id = r.player_id
     where p_board = 'ranked'
       and r.season_id = p_season and r.matches > 0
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
     -- strpos em vez de LIKE: "%" e "_" na busca são texto literal.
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

revoke all on function public.leaderboard(text, text, text, integer, integer) from public;
grant execute on function public.leaderboard(text, text, text, integer, integer) to anon, authenticated;
