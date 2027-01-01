\set ON_ERROR_STOP on
begin;

do $bloco$
declare
  v_ids     uuid[];
  v_id      uuid;
  v_email   text;
  v_n       int;
  v_antes   int;
  v_lidos   text;
  v_papel   text;
begin
  select array_agg(u.id order by u.email) into v_ids from auth.users u
   where lower(u.email) in ('papeis.designer@promo-design.invalid','papeis.approver@promo-design.invalid','papeis.viewer@promo-design.invalid');

  -- 1. so as tres contas de papel tem vinculo, e na demo
  select string_agg(u.email || '=' || m.role::text || '@' || o.slug, ', ' order by u.email) into v_lidos
    from public.organization_members m join auth.users u on u.id = m.user_id join public.organizations o on o.id = m.organization_id
   where u.email like 'papeis.%@promo-design.invalid';
  raise notice '1 vinculos: %', v_lidos;
  if v_lidos is distinct from 'papeis.approver@promo-design.invalid=approver@promo-design-demo, papeis.designer@promo-design.invalid=designer@promo-design-demo, papeis.viewer@promo-design.invalid=viewer@promo-design-demo' then
    raise exception '1 falhou: %', v_lidos;
  end if;

  -- 2. nenhuma e admin nem owner, e a demo segue com o dono owner
  select count(*) into v_n from public.organization_members
   where user_id = any(v_ids) and role in ('owner','admin');
  if v_n <> 0 then raise exception '2 falhou: % conta(s) viraram admin/owner', v_n; end if;
  select count(*) into v_n from public.organization_members m join auth.users u on u.id = m.user_id
   where m.organization_id = '00000000-0000-0000-0000-0000000000f1' and u.email = 'dono@promo-design.invalid' and m.role = 'owner';
  if v_n <> 1 then raise exception '2 falhou: dono da demo nao e mais owner'; end if;

  -- 3. nenhuma das tres existe fora da demo
  select count(*) into v_n from public.organization_members
   where user_id = any(v_ids) and organization_id <> '00000000-0000-0000-0000-0000000000f1';
  if v_n <> 0 then raise exception '3 falhou: % vinculo(s) fora da demo', v_n; end if;

  -- 4. rodar a ida duas vezes nao duplica nem troca papel (ja rodou duas vezes);
  --    agora uma terceira, contando as linhas
  select count(*) into v_antes from public.organization_members;
  insert into public.organization_members (organization_id, user_id, role)
  select o.id, u.id, v.papel::public.app_role
    from (values ('papeis.designer@promo-design.invalid','designer'),
                 ('papeis.approver@promo-design.invalid','approver'),
                 ('papeis.viewer@promo-design.invalid','viewer')) as v(email, papel)
    join auth.users u on lower(u.email) = v.email
    join public.organizations o on o.slug = 'promo-design-demo'
   where not exists (select 1 from public.organization_members m where m.organization_id = o.id and m.user_id = u.id);
  if (select count(*) from public.organization_members) <> v_antes then
    raise exception '4 falhou: a terceira execucao criou linha';
  end if;

  -- 5/6. cada conta logada: so a demo, so o proprio papel entre as papeis, so o cliente da demo
  foreach v_id in array v_ids loop
    select lower(split_part(u.email, '.', 2)) into v_papel from auth.users u where u.id = v_id;
    v_papel := replace(v_papel, '@promo-design', '');
    perform set_config('request.jwt.claim.sub', v_id::text, true);
    execute 'set local role authenticated';
    execute 'select count(*) from public.organization_members where organization_id <> $1' into v_n using '00000000-0000-0000-0000-0000000000f1'::uuid;
    reset role;
    if v_n <> 0 then raise exception '5 falhou: % enxerga membro de outra organizacao (%)', v_id, v_n; end if;
    execute 'set local role authenticated';
    execute 'select count(*) from public.organization_members where user_id = $1' into v_n using v_id;
    reset role;
    if v_n <> 1 then raise exception '5 falhou: % nao enxerga o proprio papel (% linhas)', v_id, v_n; end if;
    execute 'set local role authenticated';
    execute 'select string_agg(c.name, '' | '') from public.clients c' into v_lidos;
    reset role;
    if v_lidos is distinct from 'Cliente da demo' then
      raise exception '6 falhou: % leu cliente(s) de fora: %', v_id, v_lidos;
    end if;
    execute 'set local role authenticated';
    execute 'select count(*) from public.organizations' into v_n;
    reset role;
    raise notice '   conta % (papel %): membros de fora=0, proprio papel=1, clientes=%, organizacoes visiveis=%', v_id, v_papel, v_lidos, v_n;
  end loop;

  -- 7. o desfazer tira so as tres
  update public.organization_members m
     set arquivado_em = now(), arquivado_por = null
    from auth.users u, public.organizations o
   where m.user_id = u.id and o.id = m.organization_id
     and o.slug = 'promo-design-demo'
     and lower(u.email) in ('papeis.designer@promo-design.invalid','papeis.approver@promo-design.invalid','papeis.viewer@promo-design.invalid')
     and m.arquivado_em is null;
  select count(*) into v_n from public.organization_members where user_id = any(v_ids) and arquivado_em is null;
  if v_n <> 0 then raise exception '7 falhou: desfazer deixou % vinculo vivo', v_n; end if;
  select count(*) into v_n from public.organization_members m join auth.users u on u.id = m.user_id
   where m.organization_id = '00000000-0000-0000-0000-0000000000f1' and u.email = 'dono@promo-design.invalid' and m.arquivado_em is null;
  if v_n <> 1 then raise exception '7 falhou: desfazer arquivou o dono da demo'; end if;
  select count(*) into v_n from public.organization_members where organization_id = '00000000-0000-0000-0000-0000000000f2' and arquivado_em is null;
  if v_n <> 1 then raise exception '7 falhou: desfazer tocou na outra organizacao'; end if;
  select count(*) into v_n from auth.users where email like 'papeis.%@promo-design.invalid';
  if v_n <> 3 then raise exception '7 falhou: desfazer apagou conta (sobraram %)', v_n; end if;

  raise notice 'SEGUNDO TESTE #518: PODE -- 7 verificacoes ok (3 contas so na demo, nenhuma admin/owner, ida 3x sem duplicar, isolamento por organizacao, desfazer tira so as 3)';
end
$bloco$;

rollback;
