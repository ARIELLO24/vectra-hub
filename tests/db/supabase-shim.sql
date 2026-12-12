-- Imitação mínima do que o Supabase já fornece, só para testar as migrações no PGlite.
-- NÃO é aplicada em nenhum projeto real.

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;
grant usage on schema auth to anon, authenticated, service_role;

create table auth.users (
  id    uuid primary key,
  email text unique
);

-- No Supabase, auth.uid() lê o "sub" do JWT da requisição.
create function auth.uid() returns uuid
language sql stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant execute on function auth.uid() to anon, authenticated, service_role;

grant usage on schema public to anon, authenticated, service_role;
-- O Supabase dá privilégios amplos por padrão em public; a migração de RLS precisa revogá-los.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
