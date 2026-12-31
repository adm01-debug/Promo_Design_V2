-- Prova que a conta de papel enxerga o PROPRIO papel (e so ele), que o convite
-- pendente do proprio e-mail fica legivel e que o gestor segue vendo os convites vivos do time — banco descartavel, nunca producao:
--
--   docker exec -i <container> psql -U postgres -d postgres -v ON_ERROR_STOP=1 \
--     < supabase/tests/ensaio_contas_de_papel.sql      (monta o cenario)
--   ... < supabase/migrations/20270109100000_contas_de_papel_na_demo.sql
--   ... < supabase/tests/ensaio_politicas_do_papel.sql   (6 verificacoes)
--
-- Cenario: tres contas de papel, o admin do dono, a organizacao promo-design-demo
-- e um convite pendente para outra pessoa.
begin;

do $guard$
begin
  if not exists (select 1 from public.organization_members) then
    raise exception 'rode antes o supabase/tests/ensaio_contas_de_papel.sql';
  end if;
end;
$guard$;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'convidado@promo-design.invalid')
on conflict (id) do nothing;

truncate public.organization_invites;
insert into public.organization_invites (organization_id, email)
select o.id, 'convidado@promo-design.invalid'
  from public.organizations o where o.slug = 'promo-design-demo';

do $verif$
declare
  v_designer  uuid;
  v_owner     uuid;
  v_convidado uuid;
  v_nenhum    integer;
  v_visiveis  integer;
  v_orgs      integer;
  v_convites  integer;
begin
  select id into v_designer  from auth.users where email = 'papeis.designer@promo-design.invalid';
  select id into v_owner     from auth.users where email = 'ti@promobrindes.com.br';
  select id into v_convidado from auth.users where email = 'convidado@promo-design.invalid';

  -- 1. sem login, a tabela nao entrega nada (o dono do banco, que roda o ensaio,
  -- ignora RLS: por isso o bloco roda com a role do request)
  set local role authenticated;
  -- auth.uid() le a claim de request.jwt.claims, ausente aqui: o stub do cenario nao aguenta ''
  perform set_config('request.jwt.claims', '{}', true);
  perform set_config('row_security', 'on', true);
  select count(*) into v_nenhum from public.organization_members;
  reset role;
  if v_nenhum <> 0 then
    raise exception 'sem login a tabela entregou % linha(s)', v_nenhum;
  end if;

  -- 2. a conta de papel le a propria linha (OrganizationContext)
  set local role authenticated;
  perform set_config('row_security', 'on', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_designer, 'role', 'authenticated')::text, true);

  select count(*), count(distinct organization_id) into v_visiveis, v_orgs
    from public.organization_members;
  select count(*) into v_convites from public.organization_invites;
  reset role;
  if v_visiveis < 1 then
    raise exception 'a conta de papel nao enxerga o proprio papel (0 linhas)';
  end if;
  if v_orgs <> 1 then
    raise exception 'a conta de papel deveria enxergar 1 organizacao, enxergou %', v_orgs;
  end if;

  -- 3. nao ve o convite de outra pessoa
  if v_convites <> 0 then
    raise exception 'a conta de papel leu convite de outro e-mail (% linhas)', v_convites;
  end if;

  -- 4. o convidado ve o proprio convite pendente (o FOR UPDATE do aceite depende disso)
  set local role authenticated;
  perform set_config('row_security', 'on', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_convidado, 'role', 'authenticated')::text, true);

  select count(*) into v_convites from public.organization_invites;
  reset role;
  if v_convites <> 1 then
    raise exception 'o convidado deveria ver 1 convite, viu %', v_convites;
  end if;

  -- 5. o dono continua enxergando a equipe inteira
  set local role authenticated;
  perform set_config('row_security', 'on', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);

  select count(*) into v_visiveis from public.organization_members;
  reset role;
  if v_visiveis < 4 then
    raise exception 'o dono deveria enxergar os 4 membros, enxergou %', v_visiveis;
  end if;

  raise notice 'ensaio politicas do papel: 5 verificacoes ok';
end;
$verif$;

rollback;

-- 6. o convite vivo continua vendo quem gerencia o time (a permissiva "Org admins can
-- view invites" de 20260513165753) e o arquivado some para o gestor tambem
begin;
truncate public.organization_invites;
insert into public.organization_invites (organization_id, email)
select o.id, 'novo@promo-design.invalid' from public.organizations o where o.slug = 'promo-design-demo';
-- o cenario monta so a restritiva; aqui entra a permissiva que a producao tem desde 20260513165753.
-- has_any_role e a de 20260421115646, que o cenario nao monta (o cenario tem so is_member_of).
do $prep6$ begin
create or replace function public.has_any_role(_user_id uuid, _org_id uuid, _roles public.app_role[])
returns boolean language sql stable security definer set search_path to 'public'
as $fn$
  select exists (select 1 from public.organization_members
    where user_id = _user_id and organization_id = _org_id and role = any(_roles));
$fn$;
drop policy if exists "Org admins can view invites" on public.organization_invites;
create policy "Org admins can view invites" on public.organization_invites for select to authenticated
  using (public.has_any_role((select auth.uid()), organization_id, array['owner'::public.app_role, 'admin'::public.app_role]));
end $prep6$;
do $convite_do_gestor$
declare
  v_owner   uuid;
  v_gestor  uuid;
  v_convites integer;
begin
  select id into v_owner  from auth.users where email = 'ti@promobrindes.com.br';
  select id into v_gestor from auth.users where email = 'papeis.approver@promo-design.invalid';
  -- o ensaio roda como dono do banco (bypassa RLS): promove e insere sem policy
  insert into public.organization_members (organization_id, user_id, role)
  select o.id, v_gestor, 'admin' from public.organizations o
   where o.slug = 'promo-design-demo'
     and not exists (select 1 from public.organization_members m where m.organization_id = o.id and m.user_id = v_gestor);
  insert into public.organization_invites (organization_id, email, arquivado_em)
  select o.id, 'convidado@promo-design.invalid', now() from public.organizations o where o.slug = 'promo-design-demo';

  set local role authenticated;
  perform set_config('row_security', 'on', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  select count(*) into v_convites from public.organization_invites;
  reset role;
  if v_convites <> 1 then
    raise exception 'o dono deveria ver o convite vivo da equipe (o arquivado fica fora), viu %', v_convites;
  end if;
  raise notice 'ensaio politicas do papel: dono ve o convite vivo ok';
end;
$convite_do_gestor$;
rollback;
