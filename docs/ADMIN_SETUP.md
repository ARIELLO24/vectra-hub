# Configurar banco e painel (Supabase)

> Nada disto foi feito ainda. Cada passo que cria ou altera algo remoto precisa da autorização do proprietário.
> Segredos nunca vão para o chat nem para o Git: só para `.env.local` e para as variáveis do servidor de deploy.

## 1. Projeto

1. Crie um projeto no [Supabase](https://supabase.com). O plano gratuito basta para o MVP.
2. Em **Project Settings → API**, copie a URL do projeto e a **publishable key**. Não use a `service_role` no site.

## 2. Migrações (alteração remota, só com autorização)

As migrações ficam em `supabase/migrations/` e são aplicadas em ordem de nome:

1. `20261212000100_initial_schema.sql`: tabelas, restrições e índices.
2. `20261212000200_rls.sql`: RLS, privilégios e `private.is_admin()`.
3. `20261212000300_leaderboard.sql`: função `public.leaderboard()`.
4. `20261213000100_lifetime_stats_and_sync.sql`: estatísticas vitalícias (sem temporada), `sync_upsert_players()`, `sync_runs`, a nova `leaderboard()` e `hub_overview()`.

Opções:
- **SQL Editor** do painel: cole e rode cada arquivo, na ordem.
- **Supabase CLI** (não instalado nesta máquina): `supabase link` e depois `supabase db push`.

Depois, se quiser, rode `supabase/seed.sql`. Ele cria a Temporada 1 e as 4 atualizações iniciais como **rascunho**.

Todas as migrações foram testadas localmente com PGlite (`npm run test`, pasta `tests/db`). O PGlite usa PostgreSQL 19 e o Supabase uma versão anterior; o SQL evita recursos novos, mas confira o resultado da primeira aplicação.

## 3. Login por link no e-mail

1. Em **Authentication → URL Configuration**:
   - **Site URL**: a URL pública do site (ou `http://localhost:3000` em desenvolvimento).
   - **Redirect URLs**: adicione `<SITE_URL>/auth/confirm`.
2. **Modelo do e-mail: não é preciso mudar.** No plano gratuito o Supabase não deixa editar os modelos sem SMTP próprio, e o site funciona com o e-mail padrão: o link passa por `/auth/v1/verify` e volta para `/auth/confirm?code=...`, que troca o código pela sessão (`exchangeCodeForSession`, fluxo PKCE). Se um dia houver SMTP próprio, também funciona o modelo com `token_hash`:
   ```html
   <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/admin">Entrar</a></p>
   ```
   O e-mail padrão do Supabase só entrega para membros da organização e manda poucos e-mails por hora; para testes do proprietário isso basta.
3. O site pede o link com `shouldCreateUser: false`, então **o login não cria contas**. Crie o usuário admin em **Authentication → Users → Add user** (convite por e-mail).

## 4. Dar permissão de admin

No **SQL Editor**, rodando como `postgres` (o site nunca consegue escrever nesta tabela):

```sql
insert into public.admin_roles (user_id, note)
select id, 'proprietário' from auth.users where email = '<seu e-mail>';
```

Para revogar: `delete from public.admin_roles where user_id = '<uuid>';`

## 5. Variáveis de ambiente

Em `.env.local` (desenvolvimento) e no provedor de deploy:

```bash
SUPABASE_URL=https://<projeto>.supabase.co
SUPABASE_PUBLISHABLE_KEY=<publishable key>
NEXT_PUBLIC_SITE_URL=https://<site>
VECTRA_CONTENT_SOURCE=supabase   # /updates passa a ler do banco
```

As variáveis do Supabase são lidas pelo servidor em tempo de execução: basta reiniciar o servidor depois de mudá-las. `VECTRA_CONTENT_SOURCE` afeta o que é pré-renderizado, então defina antes do build.

## 6. Conferir

1. Abra `/admin`: deve redirecionar para `/admin/login`.
2. Peça o link, abra o e-mail e entre. A lista de atualizações deve aparecer.
3. Publique um rascunho e abra `/updates`. Ele aparece na hora, porque o cache é invalidado com `updateTag`.
4. Entre com um usuário que **não** está em `admin_roles`: deve aparecer "Sem permissão".
