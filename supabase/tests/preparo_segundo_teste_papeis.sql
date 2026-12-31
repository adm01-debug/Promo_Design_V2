-- Preparo do SEGUNDO TESTE da #518 (contas de papel na demo).
--
-- Copia minima da estrutura real, no estado ANTES da migration
-- 20270109100000 (contas de papel existem, mas ainda sem vinculo), mais:
--   * o arquivo da migration 20270109100000 tal como foi entregue, ao lado
--     (`..._origem.sql`), para rodar depois da migration de verdade (e uma
--     segunda vez, para provar a ida repetida);
--   * uma SEGUNDA organizacao (Outra Empresa) com um cliente dela, para provar
--     que nenhuma conta de papel le dado de outra organizacao;
--   * a policy de SELECT de `clients` como esta na producao (por organizacao).
-- Roda em banco descartavel, antes da migration. Nunca em producao.
begin;

create extension if not exists pgcrypto;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
end $$;

create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email varchar(255),
  created_at timestamptz default now()
);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('owner','admin','designer','approver','viewer');
  end if;
end $$;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz default now()
);

create table if not exists public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null default 'viewer',
  created_at timestamptz default now(),
  arquivado_em timestamptz,
  arquivado_por uuid,
  primary key (organization_id, user_id)
);
alter table public.organization_members enable row level security;

create or replace function public.is_member_of(_user uuid, _org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organization_members m
                  where m.user_id = _user and m.organization_id = _org and m.arquivado_em is null);
$$;

create table if not exists public.organization_invites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  token text not null unique,
  invited_by uuid,
  created_at timestamptz default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz
);
alter table public.organization_invites enable row level security;

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  created_at timestamptz default now()
);
alter table public.clients enable row level security;
create policy "Org members read own clients" on public.clients
  for select to authenticated
  using (public.is_member_of((select auth.uid()), organization_id));

-- policies como a 20261231235000 deixa (estado antes da ida)
drop policy if exists "Members can view org members" on public.organization_members;
create policy "Members can view org members" on public.organization_members
  for select to authenticated
  using (
    exists (
      select 1 from public.organization_members eu
       where eu.organization_id = organization_members.organization_id
         and eu.user_id = (select auth.uid())
         and eu.arquivado_em is null
    )
  );

drop policy if exists "Invitee can view own pending invite" on public.organization_invites;
create policy "Invitee can view own pending invite" on public.organization_invites
  for select to authenticated
  using (
    accepted_at is null
    and expires_at > now()
    and lower(email) = lower((select u.email from auth.users u where u.id = (select auth.uid())))
  );

-- duas organizacoes, as tres contas de papel e vizinhos de fora
insert into public.organizations (id, name, slug) values
  ('00000000-0000-0000-0000-0000000000f1', 'Promo Design Demo', 'promo-design-demo'),
  ('00000000-0000-0000-0000-0000000000f2', 'Outra Empresa',     'outra-empresa')
on conflict (slug) do nothing;

-- as tres contas de papel ja existem (a API de administracao do Supabase as cria)
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'papeis.designer@promo-design.invalid'),
  ('00000000-0000-0000-0000-0000000000d2', 'papeis.approver@promo-design.invalid'),
  ('00000000-0000-0000-0000-0000000000d3', 'papeis.viewer@promo-design.invalid')
on conflict (id) do nothing;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000b1', 'dono@promo-design.invalid'),
  ('00000000-0000-0000-0000-0000000000b2', 'admin.outra@promo-design.invalid')
on conflict (id) do nothing;

insert into public.organization_members (organization_id, user_id, role) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000b1', 'owner'),
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000b2', 'admin')
on conflict do nothing;

insert into public.clients (organization_id, name) values
  ('00000000-0000-0000-0000-0000000000f1', 'Cliente da demo'),
  ('00000000-0000-0000-0000-0000000000f2', 'Cliente da outra empresa');

-- o PostgREST entra como authenticated: os mesmos privilegios que a plataforma concede
-- o PostgREST executa como 'authenticated' mas sem DONO de tabela: as policies
-- de auth.users do Supabase sao lidas com auth.uid(); aqui quem le e a funcao
-- SECURITY DEFINER is_member_of e o proprio auth.uid(), entao so o esquema importa
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;
-- o dono das tabelas vira um papel SEM bypass de RLS: como no Supabase, o
-- resultado da policy e o que a role authenticated enxerga (e nao tudo)
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'ensaio_dono') then
    create role ensaio_dono nologin;
  end if;
end $$;
grant ensaio_dono to current_user;
alter table public.organization_members owner to ensaio_dono;
alter table public.organization_invites owner to ensaio_dono;
alter table public.clients owner to ensaio_dono;
alter function auth.uid() owner to ensaio_dono;
alter function public.is_member_of(uuid, uuid) owner to ensaio_dono;
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

commit;
