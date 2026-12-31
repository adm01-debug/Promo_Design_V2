-- SEGUNDO TESTE da #518 (contas de papel na demo) -- banco descartavel, nunca producao.
--
-- Roda DEPOIS de preparo_segundo_teste_papeis.sql e da migration
-- 20270109100000_contas_de_papel_na_demo.sql. Como a migration ja foi aplicada
-- fora desta transacao, as policies e o vinculo entram de novo aqui dentro
-- (idempotentes), no mesmo texto dos arquivos, para que o teste veja o estado.
--
-- Prova, uma a uma:
--   1. so as tres contas papeis.*@promo-design.invalid ficam com papel na demo;
--   2. todas na organizacao promo-design-demo;
--   3. nenhuma vira admin nem owner;
--   4. rodar a migration duas vezes nao duplica (nem cria papel novo);
--   5. cada uma ve so o proprio papel e nao ve membro de outra organizacao;
--   6. cada uma le o cliente da demo e NENHUM cliente de outra organizacao;
--   7. o desfazer tira so as tres (as contas e o resto da organizacao ficam).
begin;

-- ida de novo, no mesmo texto da migration e do desfazer (idempotente)
insert into public.organization_members (organization_id, user_id, role)
select o.id, u.id, v.papel::public.app_role
  from (values
          ('papeis.designer@promo-design.invalid', 'designer'),
          ('papeis.approver@promo-design.invalid', 'approver'),
          ('papeis.viewer@promo-design.invalid',   'viewer')
       ) as v(email, papel)
  join auth.users u on lower(u.email) = v.email
  join public.organizations o on o.slug = 'promo-design-demo'
where not exists (
        select 1 from public.organization_members m
         where m.organization_id = o.id and m.user_id = u.id
       );

drop policy if exists "Members can view org members" on public.organization_members;
create policy "Members can view org members" on public.organization_members
  for select to authenticated
  using (
    is_member_of((select auth.uid()), organization_id)
    or (user_id = (select auth.uid()) and arquivado_em is null)
  );

do $bloco$
declare
  v_ids     uuid[] := '{}';
  v_email   text;
  v_id      uuid;
  v_role    text;
  v_n       int;
  v_antes   int;
  v_lidos   text;
begin
  -- 1/2/3. as tres contas, na demo, sem papel de administrador
  for v_email in
    select * from unnest(array['papeis.designer@promo-design.invalid',
                               'papeis.approver@promo-design.invalid',
                               'papeis.viewer@promo-design.invalid'])
  loop
    select u.id into v_id from auth.users u where lower(u.email) = v_email;
    if v_id is null then raise exception '1: conta % nao existe no preparo', v_email; end if;
    v_ids := v_ids || v_id;
    select count(*) into v_n
      from public.organization_members m
     where m.user_id = v_id and m.arquivado_em is null;
    if v_n <> 1 then
      raise exception '1: % tem % vinculos vivos (deveria ter 1)', v_email, v_n;
    end if;
    select o.slug, m.role::text into v_lidos, v_role
      from public.organization_members m
      join public.organizations o on o.id = m.organization_id
     where m.user_id = v_id and m.arquivado_em is null;
    if v_lidos <> 'promo-design-demo' then
      raise exception '2: vinculo fora da demo: %', v_lidos;
    end if;
    if v_role in ('owner','admin') then
      raise exception '3: conta de papel virou %', v_role;
    end if;
  end loop;

  -- 4. rodar a ida de novo nao duplica nem cria vinculo
  v_antes := (select count(*) from public.organization_members);
  insert into public.organization_members (organization_id, user_id, role)
  select o.id, u.id, v.papel::public.app_role
    from (values ('designer'),('approver'),('viewer')) as v(papel)
    join auth.users u on lower(u.email) = 'papeis.' || v.papel || '@promo-design.invalid'
    join public.organizations o on o.slug = 'promo-design-demo'
  where not exists (select 1 from public.organization_members m
                     where m.organization_id = o.id and m.user_id = u.id);
  if (select count(*) from public.organization_members) <> v_antes then
    raise exception '4: a segunda execucao criou membro';
  end if;

  -- 5/6. cada conta logada: ve so o proprio papel e so o cliente da demo
  foreach v_id in array v_ids loop
    perform set_config('request.jwt.claim.sub', v_id::text, true);
    execute 'set local role authenticated';
    -- a conta de papel enxerga a si mesma e os colegas da DEMO (e mais ninguem)
    execute 'select count(*) from public.organization_members' into v_n;
    execute 'select count(*) from public.organization_members where organization_id <> ''00000000-0000-0000-0000-0000000000f1''' into v_antes;
    if v_antes <> 0 then
      raise exception '5: conta % enxerga % membro(s) de outra organizacao', v_id, v_antes;
    end if;
    execute 'select count(*) from public.organization_members where user_id = $1' into v_n using v_id;
    if v_n <> 1 then
      raise exception '5: conta % nao enxerga o proprio papel (% linhas)', v_id, v_n;
    end if;
    execute 'select count(*) from public.clients' into v_n;
    if v_n <> 1 then
      raise exception '6: conta % enxerga % clientes (deveria enxergar so o da demo)', v_id, v_n;
    end if;
    select string_agg(c.name, ' | ') into v_lidos from public.clients c;
    if v_lidos <> 'Cliente da demo' then
      raise exception '6: conta % leu cliente de fora: %', v_id, v_lidos;
    end if;
    reset role;
  end loop;

  -- 7. o desfazer tira so as tres
  update public.organization_members m
     set arquivado_em = now(), arquivado_por = null
   where m.user_id = any(v_ids)
     and m.organization_id = '00000000-0000-0000-0000-0000000000f1'
     and m.arquivado_em is null;
  select count(*) into v_n from public.organization_members
   where user_id = any(v_ids) and arquivado_em is null;
  if v_n <> 0 then raise exception '7: o desfazer deixou % vinculo vivo', v_n; end if;
  select count(*) into v_n from public.organization_members
   where organization_id = '00000000-0000-0000-0000-0000000000f1' and arquivado_em is null;
  if v_n <> 1 then  -- so o dono da demo segue vivo; o admin da outra organizacao nao foi tocado
    raise exception '7: o desfazer mexeu em quem nao devia (% vivos na demo)', v_n;
  end if;
  select count(*) into v_n from public.organization_members
   where organization_id = '00000000-0000-0000-0000-0000000000f2' and arquivado_em is null;
  if v_n <> 1 then raise exception '7: o desfazer tocou na outra organizacao'; end if;

  raise notice 'segundo teste papeis: 7 verificacoes ok';
end
$bloco$;

rollback;
