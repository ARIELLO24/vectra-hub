-- Vectra Hub — autorização no banco (RLS).
-- Princípio: esconder botão não é autorização. Toda escrita do site passa por estas políticas.
--
-- Papéis do Supabase:
--   anon          visitante sem login (chave publicável)
--   authenticated usuário logado (qualquer um; ser admin depende de admin_roles)
--   service_role  servidor de sincronização (ignora RLS; nunca vai para o navegador)

-- ---------------------------------------------------------------------------
-- Função de autorização em schema não exposto pela API (private)
-- security definer: consegue ler admin_roles mesmo com RLS; search_path vazio evita sequestro.
-- ---------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_roles where user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Começa do zero: remove qualquer privilégio padrão e concede só o necessário.
-- ---------------------------------------------------------------------------
revoke all on public.players, public.seasons, public.player_stats, public.ranked_stats,
              public.updates, public.admin_roles
  from anon, authenticated;

alter table public.players      enable row level security;
alter table public.seasons      enable row level security;
alter table public.player_stats enable row level security;
alter table public.ranked_stats enable row level security;
alter table public.updates      enable row level security;
alter table public.admin_roles  enable row level security;

-- Dados públicos do jogo: leitura para todos, escrita só pela sincronização (service_role).
grant select on public.players, public.seasons, public.player_stats, public.ranked_stats to anon, authenticated;

create policy "players: leitura pública" on public.players
  for select to anon, authenticated using (true);
create policy "seasons: leitura pública" on public.seasons
  for select to anon, authenticated using (true);
create policy "player_stats: leitura pública" on public.player_stats
  for select to anon, authenticated using (true);
create policy "ranked_stats: leitura pública" on public.ranked_stats
  for select to anon, authenticated using (true);

-- Atualizações: público vê só publicadas; admin vê e edita tudo.
grant select on public.updates to anon, authenticated;
grant insert, update, delete on public.updates to authenticated;

create policy "updates: leitura das publicadas" on public.updates
  for select to anon, authenticated
  using (status = 'published' or (select private.is_admin()));

create policy "updates: admin cria" on public.updates
  for insert to authenticated
  with check ((select private.is_admin()));

create policy "updates: admin edita" on public.updates
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "updates: admin remove" on public.updates
  for delete to authenticated
  using ((select private.is_admin()));

-- admin_roles: cada usuário só consegue saber se ELE é admin. Ninguém escreve pelo site.
grant select on public.admin_roles to authenticated;

create policy "admin_roles: ver a própria linha" on public.admin_roles
  for select to authenticated
  using (user_id = (select auth.uid()));
