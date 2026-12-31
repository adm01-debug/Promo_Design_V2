-- Ensaio da E085 (contas de papel), roda em banco descartavel -- nunca producao.
--
--   pg-descartavel subir --imagem postgres:17
--   psql "$URL" -v ON_ERROR_STOP=1 -f supabase/tests/ensaio_contas_de_papel.sql
--
-- O QUE ELE PROVA
--   1. aplica a migration duas vezes: a segunda nao duplica nem troca papel;
--   2. cada conta de papel fica com o papel certo e nenhuma fica com owner/admin;
--   3. a volta remove so as tres linhas e deixa o admin do dono intacto;
--   4. reaplicar depois da volta devolve as tres linhas.
--
-- Monta so o minimo que a migration toca (auth.users, organizations,
-- organization_members com o enum real): o resto da estrutura nao importa aqui.
begin;

do $prep$
begin
  if to_regtype('public.app_role') is null then
    create type public.app_role as enum ('owner','admin','designer','approver','viewer');
  end if;
  if to_regclass('auth.users') is null then
    create schema if not exists auth;
    create table auth.users (
      id uuid primary key default gen_random_uuid(),
      email text,
      email_confirmed_at timestamptz default now()
    );
    -- a plataforma entrega auth.uid() e is_member_of() le o JWT do request
    create or replace function auth.uid() returns uuid language sql stable as $fn$
      select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid;
    $fn$;
  end if;
  if to_regclass('public.organizations') is null then
    create table public.organizations (id uuid primary key default gen_random_uuid(), slug text unique);
  end if;
  -- papeis do PostgREST: as policies sao para 'authenticated'
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin;
  end if;
  grant usage on schema public to authenticated;
  -- a plataforma concede os privilegios de tabela (o PostgREST entra como
  -- 'authenticated'); aqui o ensaio precisa dos mesmos
  execute 'grant select, insert, update, delete on all tables in schema public to authenticated';
  execute 'alter default privileges in schema public
             grant select, insert, update, delete on tables to authenticated';
  if to_regclass('public.organization_members') is null then
    create table public.organization_members (
      id uuid primary key default gen_random_uuid(),
      organization_id uuid not null references public.organizations(id) on delete cascade,
      user_id uuid not null references auth.users(id) on delete cascade,
      role public.app_role not null,
      arquivado_em timestamptz
    );
    -- como em producao depois de 20261231235000: indice unico PARCIAL (so a linha viva)
    create unique index uq_organization_members_vivo
      on public.organization_members (organization_id, user_id) where arquivado_em is null;
  end if;
  -- em producao (Supabase) as tabelas de public nascem com RLS ligada
  if not (select relrowsecurity from pg_class where oid = 'public.organization_members'::regclass) then
    alter table public.organization_members enable row level security;
  end if;
  if to_regclass('public.organization_invites') is null then
    -- a tabela que a migration tambem mexe (policy do proprio convite)
    create table public.organization_invites (
      id uuid primary key default gen_random_uuid(),
      organization_id uuid not null references public.organizations(id) on delete cascade,
      email text not null,
      token uuid not null default gen_random_uuid(),
      accepted_at timestamptz,
      expires_at timestamptz not null default now() + interval '7 days',
      arquivado_em timestamptz
    );
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.organization_invites'::regclass) then
    alter table public.organization_invites enable row level security;
  end if;
  -- o Supabase concede leitura de auth.users a authenticated; o proprio usuario le o e-mail no cliente
  execute 'grant select on auth.users to authenticated';
end;
$prep$;

insert into public.organizations (id, slug)
values ('00000000-0000-0000-0000-000000000010', 'promo-design-demo')
on conflict (slug) do nothing;

insert into auth.users (email) values
  ('papeis.designer@promo-design.invalid'),
  ('papeis.approver@promo-design.invalid'),
  ('papeis.viewer@promo-design.invalid'),
  ('ti@promobrindes.com.br')
on conflict do nothing;

-- admin do dono: nao pode ser tocado pela migration nem pela volta
insert into public.organization_members (organization_id, user_id, role)
select o.id, u.id, 'admin'::public.app_role
  from public.organizations o, auth.users u
 where o.slug = 'promo-design-demo' and u.email = 'ti@promobrindes.com.br'
on conflict do nothing;

commit;

-- Como em producao: is_member_of() e SECURITY DEFINER (20261231235000:77-85).
create or replace function public.is_member_of(_user_id uuid, _org_id uuid)
returns boolean language sql stable security definer set search_path to 'public'
as $fn$
  select exists (select 1 from public.organization_members
    where user_id = _user_id and organization_id = _org_id and arquivado_em is null);
$fn$;
grant execute on function public.is_member_of(uuid, uuid) to authenticated;

-- A restritiva de 20261231235000 (linha 214): a base do bug do convite.
drop policy if exists "Arquivado fica fora das listas" on public.organization_invites;
create policy "Arquivado fica fora das listas" on public.organization_invites as restrictive
  for select to authenticated using (arquivado_em is null);
