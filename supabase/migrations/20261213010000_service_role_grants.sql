-- Vectra Hub — privilégios explícitos para a sincronização (service_role).
--
-- Descoberto no primeiro teste real (2026-12-12): projetos novos do Supabase não concedem privilégios
-- de tabela ao service_role por padrão. O service_role ignora RLS, mas ainda precisa de GRANT.
-- Concede só o que a sincronização usa (menor privilégio). updates e admin_roles ficam de fora:
-- quem mexe nelas é o admin pelo site (RLS) ou o proprietário via SQL.

grant select, insert, update on public.players      to service_role;
grant select, insert, update on public.player_stats to service_role;
grant select, insert, update on public.ranked_stats to service_role;
grant select, insert         on public.sync_runs    to service_role;
grant select                 on public.seasons      to service_role;

-- Colunas identity (players.id, sync_runs.id) usam sequências.
grant usage on all sequences in schema public to service_role;
