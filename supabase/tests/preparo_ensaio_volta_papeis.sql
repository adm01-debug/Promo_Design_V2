-- Estrutura minima para o ensaio da volta da E085 (contas de papel).
create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null,
  role text not null default 'viewer',
  invited_by uuid,
  arquivado_em timestamptz,
  arquivado_por uuid,
  created_at timestamptz not null default now()
);
create unique index if not exists uq_organization_members_vivo
  on public.organization_members (organization_id, user_id) where arquivado_em is null;
create table if not exists public.organization_invites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  email text not null, token uuid not null default gen_random_uuid(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz, arquivado_em timestamptz, arquivado_por uuid,
  created_at timestamptz not null default now()
);
create or replace function public.is_member_of(_user_id uuid, _org_id uuid)
returns boolean language sql stable security definer set search_path = 'public' as $$
  select exists (select 1 from public.organization_members
    where user_id = _user_id and organization_id = _org_id and arquivado_em is null);
$$;
alter table public.organization_members enable row level security;
alter table public.organization_invites enable row level security;
drop policy if exists "Members can view org members" on public.organization_members;
create policy "Members can view org members" on public.organization_members
  for select to authenticated
  using (is_member_of((select auth.uid()), organization_id));

-- Mesmo INSERT da 20270109100000 (sem `conflict` no texto do arquivo: o alvo e
-- organizacao + papel; aqui basta o join pelos tres e-mails).
insert into public.organization_members (organization_id, user_id, role)
select o.id, u.id, v.papel
  from (values
          ('papeis.designer@promo-design.invalid', 'designer'),
          ('papeis.approver@promo-design.invalid', 'approver'),
          ('papeis.viewer@promo-design.invalid',   'viewer')
       ) as v(email, papel)
  join auth.users u on lower(u.email) = v.email
  join public.organizations o on o.slug = 'promo-design-demo'
 where not exists (
   select 1 from public.organization_members m
    where m.organization_id = o.id and m.user_id = u.id and m.arquivado_em is null);

-- Policies da 20270110100000 (a parte que o desfazer reverte).
drop policy if exists "Convidado ve o proprio convite" on public.organization_invites;
create policy "Convidado ve o proprio convite" on public.organization_invites
  for select to authenticated
  using (
    accepted_at is null
    and expires_at > now()
    and lower(email) = lower((select u.email from auth.users u where u.id = (select auth.uid())))
  );