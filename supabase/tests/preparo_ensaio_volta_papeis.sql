-- Preparo do ensaio da volta da 20270109100000 (contas de papel na demo).
-- Deixa o banco exatamente como a ida o encontra na producao: estrutura minima,
-- policies vigentes e as tres contas de papel vivas. Roda antes do ensaio.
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
-- stub do GoTrue: auth.uid() devolve nulo aqui (o ensaio nao usa RLS)
-- (a funcao real is_member_of entra depois da tabela)
create or replace function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;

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

-- a producao tem a funcao e a policy real (20261231235000); o preparo antigo
-- nao a montava e a migration quebrava com "function is_member_of does not exist"
create or replace function public.is_member_of(_user_id uuid, _org_id uuid)
returns boolean language sql stable security definer set search_path = 'public' as $function$
  select exists (select 1 from public.organization_members
    where user_id = _user_id and organization_id = _org_id and arquivado_em is null);
$function$;
grant execute on function public.is_member_of(uuid, uuid) to authenticated;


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

-- policies como a 20261231235000 deixa: estado antes da ida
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

-- policy que a ida (20270109100000) cria
drop policy if exists "Convidado ve o proprio convite" on public.organization_invites;
create policy "Convidado ve o proprio convite" on public.organization_invites
  for select to authenticated
  using (
    accepted_at is null
    and expires_at > now()
    and lower(email) = lower((select u.email from auth.users u where u.id = (select auth.uid())))
  );

-- organizacao da demo e as tres contas de papel, vivas
insert into public.organizations (id, name, slug)
values ('00000000-0000-0000-0000-0000000000f1', 'Promo Design Demo', 'promo-design-demo')
on conflict (slug) do nothing;

insert into auth.users (email)
select v.email
  from (values ('papeis.designer@promo-design.invalid'),
               ('papeis.approver@promo-design.invalid'),
               ('papeis.viewer@promo-design.invalid')) as v(email)
 where not exists (select 1 from auth.users u where lower(u.email) = v.email);

delete from public.organization_members m
 where m.arquivado_em is not null
   and exists (select 1 from auth.users u where u.id = m.user_id and u.email like 'papeis.%@promo-design.invalid');

insert into public.organization_members (organization_id, user_id, role)
select o.id, u.id, v.papel::public.app_role
  from (values ('designer'),('approver'),('viewer')) as v(papel)
  join public.organizations o on o.slug = 'promo-design-demo'
  join auth.users u on lower(u.email) = 'papeis.' || v.papel || '@promo-design.invalid'
 where not exists (select 1 from public.organization_members m
                    where m.organization_id = o.id and m.user_id = u.id and m.arquivado_em is null);

commit;

select count(*) as membros_vivos from public.organization_members where arquivado_em is null;