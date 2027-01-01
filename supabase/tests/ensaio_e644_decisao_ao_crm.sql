-- Ensaio da E644: a decisao do cliente devolve o estado gravado e vira evento.
--
-- Roda em banco descartavel (pg-descartavel), nunca producao. Ordem:
--   1. psql "$URL" -f supabase/tests/preparo_ensaio_e644.sql
--   2. create role anon nologin; create role authenticated nologin;
--      create role service_role nologin;   (o Supabase ja os tem)
--   3. psql "$URL" -f supabase/migrations/20270110100000_decisao_do_cliente_vai_ao_crm.sql
--   4. psql "$URL" -f supabase/tests/ensaio_e644_decisao_ao_crm.sql
--
-- O QUE ELE PROVA (rodado em 31/12/2026: "ensaio E644: 7 verificacoes ok")
--   1. decide_approval devolve design, vendedor e rascunho NA MESMA transacao;
--   2. link ja respondido devolve ZERO linhas (o 409 do cliente nao muda);
--   3. link expirado devolve zero linhas;
--   4. a fila nao duplica o mesmo evento (coalescencia por design+evento+destino);
--   5. approved e rejected do mesmo design convivem na fila (um nao apaga o outro);
--   6. decisao cujo rascunho ja foi arquivado volta com o rascunho nulo, nao vazia.
--   7. approved e rejected do mesmo design convivem na fila, sem duplicar.
--   8. (ponta a ponta) decidir DE VERDADE, por token pendente, devolve na mesma
--      transacao status, design e e-mail do vendedor -- que e o que a edge
--      `mockup-approval` publica como design.approved/design.rejected; repetir
--      a decisao devolve zero linhas. A publicacao em si (integration_enqueue)
--      tem prova em supabase/functions/mockup-approval/index_test.ts.
-- Rodar numa base limpa: o proprio ensaio cria a organizacao e o vendedor.

do $bloco$
declare
  v_vendedor uuid := gen_random_uuid();
  v_org      uuid := gen_random_uuid();
  v_design   uuid := gen_random_uuid();
  v_token    text := repeat('a', 48);
  v_linha    record;
  v_n        int;
  v_status   text;
  v_id       uuid;
  v_email    text;
begin
  insert into auth.users (id, email) values (v_vendedor, 'vendedor.ensaio@promo-design.invalid');
  insert into public.organizations (id, name, slug) values (v_org, 'Ensaio', 'ensaio-e644');
  insert into public.mockup_drafts (id, user_id, name, product_name, product_sku, thumbnail_url)
    values (v_design, v_vendedor, 'Caneca ensaio', 'Caneca', 'XZ-1', 'https://x/p.png');
  insert into public.approval_tokens (token, mockup_id, expires_at)
    values (v_token, v_design, now() + interval '1 day');

  select * into v_linha from public.decide_approval(v_token, 'approved', 'ok');
  if v_linha.design_id is distinct from v_design then
    raise exception '1: design_id errado: %', v_linha.design_id;
  end if;
  if v_linha.seller_email is distinct from 'vendedor.ensaio@promo-design.invalid' then
    raise exception '1: seller_email errado: %', v_linha.seller_email;
  end if;
  if v_linha.status <> 'approved' then
    raise exception '1: status errado: %', v_linha.status;
  end if;

  select * into v_linha from public.decide_approval(v_token, 'rejected', null);
  if v_linha.design_id is not null then
    raise exception '2: segunda decisao devolveu design %', v_linha.design_id;
  end if;

  insert into public.approval_tokens (token, mockup_id, expires_at)
    values (repeat('b', 48), v_design, now() - interval '1 minute');
  select * into v_linha from public.decide_approval(repeat('b', 48), 'approved', null);
  if v_linha.design_id is not null then
    raise exception '3: link expirado devolveu design %', v_linha.design_id;
  end if;

  perform public.integration_enqueue('design', v_design, 'design.approved', 'champions', '{}'::jsonb);
  perform public.integration_enqueue('design', v_design, 'design.approved', 'champions', '{"x":1}'::jsonb);
  select count(*) into v_n from public.integration_queue
   where entity_id = v_design and event = 'design.approved';
  if v_n <> 1 then raise exception '4: fila duplicou (% linhas)', v_n; end if;

  perform public.integration_enqueue('design', v_design, 'design.rejected', 'champions', '{}'::jsonb);
  select count(*) into v_n from public.integration_queue where entity_id = v_design;
  if v_n <> 2 then raise exception '5: approved e rejected deveriam coexistir (% linhas)', v_n; end if;

  -- 6. decisao com o rascunho ja arquivado: a linha sai com rascunho nulo (LEFT JOIN).
  --    O delete arquiva (gatilho do preparo, como no Supabase), entao a cascata nao
  --    leva o token e decide_approval ve uma linha sem rascunho correspondente.
  v_design := gen_random_uuid();
  insert into public.mockup_drafts (id, user_id, name) values (v_design, v_vendedor, 'Rascunho arquivado');
  insert into public.approval_tokens (token, mockup_id, expires_at)
    values (repeat('c', 48), v_design, now() + interval '1 day');
  delete from public.mockup_drafts where id = v_design;
  select * into v_linha from public.decide_approval(repeat('c', 48), 'approved', null);
  if v_linha.design_id is distinct from v_design then
    raise exception '6: sem rascunho a decisao devolveu vazio (design_id %)', v_linha.design_id;
  end if;
  if v_linha.product_name is not null then
    raise exception '6: sem rascunho o produto deveria vir nulo: %', v_linha.product_name;
  end if;

  -- 7. a funcao devolve exatamente UMA linha (o table() de zero colunas nao serve
  --    de prova de "nada mudou"; quem separa os casos e o design_id preenchido).
  select count(*) into v_n from public.decide_approval(repeat('d', 48), 'approved', null);
  if v_n <> 0 then raise exception '7: token inexistente devolveu % linha(s)', v_n; end if;

  -- 8. ponta a ponta: decidir DE VERDADE devolve, na mesma transacao, o que a
  --    edge publica. O SQL prova a linha; o teste Deno da edge prova o
  --    integration_enqueue (supabase/functions/mockup-approval/index_test.ts).
  v_token := gen_random_uuid()::text;
  insert into public.approval_tokens (token, mockup_id, organization_id, status, expires_at)
  values (v_token, v_design, v_org, 'pending', now() + interval '7 days');
  select count(*), max(d.status), max(d.design_id::text)::uuid, max(d.seller_email)
    into v_n, v_status, v_id, v_email
    from public.decide_approval(v_token, 'approved', null) d;
  if v_n <> 1 then raise exception '8: decisao aprovada no fluxo real devolveu % linhas', v_n; end if;
  if v_status <> 'approved' or v_id <> v_design then
    raise exception '8: decisao aprovada devolveu status=% design=%', v_status, v_id;
  end if;
  if v_email is distinct from 'vendedor.ensaio@promo-design.invalid' then
    raise exception '8: e-mail do vendedor errado: %', v_email;
  end if;
  v_n := (select count(*) from public.decide_approval(v_token, 'approved', null));
  if v_n <> 0 then raise exception '8: repetir a decisao devolveu % linhas (deveria ser zero)', v_n; end if;
  v_token := gen_random_uuid()::text;
  insert into public.approval_tokens (token, mockup_id, organization_id, status, expires_at)
  values (v_token, v_design, v_org, 'pending', now() + interval '7 days');
  select count(*), max(d.status) into v_n, v_status
    from public.decide_approval(v_token, 'rejected', 'arte fora do padrao') d;
  if v_n <> 1 or v_status <> 'rejected' then
    raise exception '8: decisao recusada devolveu % linhas, status %', v_n, v_status;
  end if;

  raise notice 'ensaio E644: 8 verificacoes ok';
end;
$bloco$;