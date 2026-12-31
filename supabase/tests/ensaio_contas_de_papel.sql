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
    create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  end if;
  if to_regclass('public.organizations') is null then
    create table public.organizations (id uuid primary key default gen_random_uuid(), slug text unique);
  end if;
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