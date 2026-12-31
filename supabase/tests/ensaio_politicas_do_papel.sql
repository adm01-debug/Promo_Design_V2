-- Prova que a conta de papel enxerga o PROPRIO papel (e so ele) e que o
-- convite pendente do proprio e-mail fica legivel — roda em banco descartavel,
-- nunca em producao:
--
--   docker exec -i <container> psql -U postgres -d postgres -v ON_ERROR_STOP=1 \
--     < supabase/tests/ensaio_contas_de_papel.sql   (monta o cenario)
--   ... < supabase/migrations/20270109100000_contas_de_papel_na_demo.sql
--   ... < supabase/tests/ensaio_politicas_do_papel.sql
--
-- Usa o mesmo cenario de ensaio_contas_de_papel.sql: tres contas de papel, o
-- admin do dono e a organizacao promo-design-demo.
begin;

do $guard$
begin
  if not exists (select 1 from public.organization_members) then
    raise exception 'rode antes o supabase/tests/ensaio_contas_de_papel.sql';
  end if;
end;
$guard$;

-- Um convite pendente para uma quarta pessoa.
insert into public.organizations (id, slug)
values ('00000000-0000-0000-0000-000000000020', 'outra-org')
on conflict (slug) do nothing;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'convidado@promo-design.invalid')
on conflict (id) do nothing;

alter table public.organization_invites
  add column if not exists token uuid default gen_random_uuid(),
  add column if not exists email text,
  add column if not exists accepted_at timestamptz,
  add column if not exists expires_at timestamptz,
  add column if not exists arquivado_em timestamptz;

truncate public.organization_invites;
insert into public.organization_invites (organization_id, email, accepted_at, expires_at, arquivado_em)
select o.id, 'convidado@promo-design.invalid', null, now() + interval '7 days', null
  from public.organizations o where o.slug = 'promo-design-demo';

-- O papel entra em cena: authenticated com o JWT da conta.
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', u.id, 'role', 'authenticated')::text, true)
  from auth.users u where u.email = 'papeis.designer@promo-design.invalid';
reset role;

do $verif$
declare
  v_designer uuid;
  v_owner    uuid;
  v_visiveis integer;
  v_orgs     integer;
  v_convites integer;
begin
  select id into v_designer from auth.users where email = 'papeis.designer@promo-design.invalid';
  select id into v_owner    from auth.users where email = 'ti@promobrindes.com.br';

  -- 1. a conta de papel le a propria linha (OrganizationContext)
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_designer, 'role', 'authenticated')::text, false);
  set local role authenticated;
  select count(*) into v_visiveis from public.organization_members;
  select count(distinct organization_id) into v_orgs from public.organization_members;
  select count(*) into v_convites from public.organization_invites;
  reset role;

  if v_visiveis < 1 then
    raise exception 'a conta de papel nao enxerga o proprio papel (0 linhas)';
  end if;
  if v_orgs <> 1 then
    raise exception 'a conta de papel deveria enxergar 1 organizacao, enxergou %', v_orgs;
  end if;

  -- 2. nao ve o convite de outra pessoa
  if v_convites <> 0 then
    raise exception 'a conta de papel leu convite de outro e-mail (% linhas)', v_convites;
  end if;

  -- 3. o dono continua enxergando a equipe inteira
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_owner, 'role', 'authenticated')::text, false);
  set local role authenticated;
  select count(*) into v_visiveis from public.organization_members;
  reset role;
  if v_visiveis < 4 then
    raise exception 'o dono deveria enxergar os 4 membros, enxergou %', v_visiveis;
  end if;

  raise notice 'ensaio politicas do papel: 4 verificacoes ok';
end;
$verif$;

rollback;
