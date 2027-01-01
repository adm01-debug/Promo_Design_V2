-- SEGUNDO TESTE da #520 (E603: item do pedido formalizado abre a O.S. de arte).
--
-- COMO RODAR (banco descartavel, nunca producao):
--   pg-descartavel subir --imagem postgres:17
--   pg-descartavel psql <nome> -f /dev/stdin < supabase/tests/preparo_segundo_teste_e603.sql
--   pg-descartavel psql <nome> -f /dev/stdin < supabase/migrations/20270111100000_os_do_pedido_formalizado.sql
--   pg-descartavel psql <nome> -f /dev/stdin < supabase/tests/segundo_teste_os_do_pedido.sql
--
-- O QUE ELE PROVA (pedido do coordenador, mural linha 11260):
--   1. pedido formalizado com 3 itens abre UMA O.S. por item -- e so uma, mesmo
--      recebendo o aviso duas vezes (pela inbox e pela funcao, direto);
--   2. prazo vazio, null, invalido ou fora do calendario nao quebra: a O.S. nasce
--      com delivery_date = hoje (piso) e nunca nula;
--   3. O.S. nao aparece para outra organizacao, nem para membro arquivado;
--   4. visitante sem login (anon) nao executa nada: nem a funcao, nem a O.S.
--
-- A RLS de verdade nao vem numa migration deste repositorio: a fixture
-- `preparo_segundo_teste_e603.sql` cria a policy de consulta com a mesma regra da
-- tela (membro vivo da organizacao), e aqui ela e recriada no mesmo texto e
-- dentro desta transacao, para valer de fato no ensaio.
begin;

drop policy if exists "Org members can view service orders" on public.service_orders;
create policy "Org members can view service orders" on public.service_orders
  for select to authenticated
  using (public.is_member_of((select auth.uid()), organization_id));
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.service_orders to authenticated;

do $bloco$
declare
  v_dono   uuid := '00000000-0000-0000-0000-00000000a101';
  v_dev    uuid := '00000000-0000-0000-0000-00000000a102';
  v_arq    uuid := '00000000-0000-0000-0000-00000000a103';
  v_alheio uuid := '00000000-0000-0000-0000-00000000a201';
  v_org_a  uuid := '00000000-0000-0000-0000-00000000b101';
  v_org_b  uuid := '00000000-0000-0000-0000-00000000b201';
  v_pedido uuid := '00000000-0000-0000-0000-00000000c101';
  v_item1  uuid := '00000000-0000-0000-0000-00000000d101';
  v_item2  uuid := '00000000-0000-0000-0000-00000000d102';
  v_item3  uuid := '00000000-0000-0000-0000-00000000d103';
  v_ev     uuid;
  v_ret    jsonb;
  v_os     public.service_orders;
  v_n      int;
  v_txt    text;
  i        int;
  v_prazos text[] := array['', '   ', '2027-13-45', 'ontem', null];
begin
  -- estado base: a organizacao do Design com owner vivo, um designer e um
  -- owner ARQUIVADO (que nao pode ser escolhido); e uma segunda organizacao,
  -- de outro cliente, que nao pode enxergar nada disto.
  insert into public.organizations (id, name, slug) values
    (v_org_a, 'Promo Design (segundo teste)', 'segundo-teste-e603-a'),
    (v_org_b, 'Outra organizacao (segundo teste)', 'segundo-teste-e603-b');
  insert into public.organization_members (organization_id, user_id, role) values
    (v_org_a, v_dono, 'owner'),
    (v_org_a, v_dev,  'designer'),
    (v_org_a, v_arq,  'owner'),
    (v_org_b, v_alheio, 'owner');
  update public.organization_members set arquivado_em = now() where user_id = v_arq;

  -- ---------------------------------------------------------------- prova 1
  -- pedido.formalizado@2, 3 itens, prazo normal
  v_ev := gen_random_uuid();
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (v_ev, 'pedido.formalizado@2', 'Promo_Champions_V2.1', now(),
    jsonb_build_object('champions_pedido_id', v_pedido::text),
    jsonb_build_object(
      'numero', 'PED-SEGUNDO-TESTE',
      'formalizado_em', '2027-01-15T12:00:00Z',
      'cliente', jsonb_build_object('nome_fantasia', 'Cliente do segundo teste'),
      'prazo', jsonb_build_object('entrega_prometida_ate', '2027-02-10T00:00:00Z'),
      'itens', jsonb_build_array(
        jsonb_build_object('champions_item_id', v_item1::text, 'nome', 'Caneca 325ml',
          'sku', 'CAN-325', 'quantidade', 50, 'fornecimento', 'estoque',
          'personalizacoes', jsonb_build_array(
            jsonb_build_object('tecnica', 'Laser', 'local', 'Frente', 'cores', 2, 'quantidade', 50))),
        jsonb_build_object('champions_item_id', v_item2::text, 'nome', 'Squeeze 500ml',
          'sku', 'SQZ-500', 'quantidade', 25, 'fornecimento', 'compra',
          'personalizacoes', jsonb_build_array(
            jsonb_build_object('tecnica', 'UV Digital', 'local', 'Corpo', 'cores', 1, 'quantidade', 25))),
        jsonb_build_object('champions_item_id', v_item3::text, 'nome', 'Camiseta',
          'sku', 'CAM-M', 'quantidade', 10, 'fornecimento', 'compra'))));

  v_ret := public.evento_inbox_processar(v_ev, null);
  if v_ret is null then
    raise exception '1: o tratador deu erro: %', (select erro from public.evento_inbox_erros where evento_id = v_ev);
  end if;
  if (v_ret ->> 'tratador') is distinct from 'design_os_dos_itens_do_pedido' then
    raise exception '1: tratador errado: %', v_ret;
  end if;
  if jsonb_array_length(v_ret -> 'abertas') <> 3 then
    raise exception '1: deveria abrir 3 O.S. (uma por item), abriu %: %', jsonb_array_length(v_ret -> 'abertas'), v_ret;
  end if;
  select count(*) into v_n from public.service_orders where champions_pedido_id = v_pedido;
  if v_n <> 3 then raise exception '1: % O.S. no banco (esperado 3)', v_n; end if;
  select count(*) into v_n from public.service_orders
   where champions_pedido_id = v_pedido group by champions_item_id having count(*) > 1;
  if v_n is not null then raise exception '1: o mesmo item abriu O.S. repetida'; end if;
  -- cada O.S. vai para a organizacao do Design, para o owner vivo (nunca o arquivado)
  select count(*) into v_n from public.service_orders
   where champions_pedido_id = v_pedido and (organization_id is distinct from v_org_a or user_id is distinct from v_dono);
  if v_n <> 0 then raise exception '1: % O.S. fora da organizacao do Design ou com dono errado', v_n; end if;

  -- aviso duplicado: o mesmo evento chega de novo (processado_em volta a nulo)
  update public.evento_inbox set processado_em = null where evento_id = v_ev;
  v_ret := public.evento_inbox_processar(v_ev, null);
  if jsonb_array_length(v_ret -> 'abertas') <> 0 then
    raise exception '1: o aviso repetido abriu % O.S. novas', jsonb_array_length(v_ret -> 'abertas');
  end if;
  if jsonb_array_length(v_ret -> 'ja_existentes') <> 3 then
    raise exception '1: o aviso repetido deveria reconhecer as 3 O.S.: %', v_ret -> 'ja_existentes';
  end if;
  -- e o aviso tambem chega por fora da inbox, chamando a funcao do tratador direto
  perform public.eventos_tratador_do_sistema(v_ev);
  select count(*) into v_n from public.service_orders where champions_pedido_id = v_pedido;
  if v_n <> 3 then raise exception '1: duplicou por chamada direta (% O.S.)', v_n; end if;

  -- ---------------------------------------------------------------- prova 2
  -- prazo vazio, invalido ou fora do calendario: nasce com o piso (hoje), sem quebrar
  for i in 1 .. array_length(v_prazos, 1) loop
    v_ev := gen_random_uuid();
    insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
    values (v_ev, 'pedido.formalizado@2', 'Promo_Champions_V2.1', now(),
      jsonb_build_object('champions_pedido_id', gen_random_uuid()::text),
      jsonb_build_object(
        'numero', 'PED-PRAZO-' || i,
        'cliente', jsonb_build_object('nome_fantasia', 'Cliente do prazo ' || i),
        'prazo', case when v_prazos[i] is null then '{}'::jsonb
                      else jsonb_build_object('entrega_prometida_ate', v_prazos[i]) end,
        'itens', jsonb_build_array(
          jsonb_build_object('champions_item_id', gen_random_uuid()::text, 'nome', 'Item do prazo ' || i,
            'quantidade', 1, 'fornecimento', 'estoque'))));
    v_ret := public.evento_inbox_processar(v_ev, null);
    if v_ret is null then
      raise exception '2: prazo % quebrou o tratador: %', coalesce(v_prazos[i], 'null'),
        (select erro from public.evento_inbox_erros where evento_id = v_ev);
    end if;
    if jsonb_array_length(v_ret -> 'abertas') <> 1 then
      raise exception '2: prazo % nao abriu a O.S.: %', coalesce(v_prazos[i], 'null'), v_ret;
    end if;
    select * into v_os from public.service_orders
     where champions_item_id = (v_ret -> 'abertas' -> 0 ->> 'champions_item_id')::uuid;
    if v_os.delivery_date is null then
      raise exception '2: prazo % deixou delivery_date nula', coalesce(v_prazos[i], 'null');
    end if;
    if v_os.delivery_date <> current_date then
      raise exception '2: prazo % deveria cair no piso (hoje), veio %', coalesce(v_prazos[i], 'null'), v_os.delivery_date;
    end if;
  end loop;

  -- ---------------------------------------------------------------- prova 3
  -- a O.S. nao aparece para outra organizacao, nem para membro arquivado
  perform set_config('request.jwt.claim.sub', v_alheio::text, true);
  execute 'set local role authenticated';
  begin
    execute 'select count(*) from public.service_orders' into v_n;
    if v_n <> 0 then raise exception '3: outra organizacao viu % O.S.', v_n; end if;
    execute 'select count(*) from public.service_orders where id = $1' into v_n using v_os.id;
    if v_n <> 0 then raise exception '3: outra organizacao viu a O.S. pelo id'; end if;
  exception when others then
    begin execute 'reset role'; exception when others then null; end;
    raise;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', v_arq::text, true);
  execute 'set local role authenticated';
  begin
    execute 'select count(*) from public.service_orders' into v_n;
    if v_n <> 0 then raise exception '3: membro arquivado viu % O.S.', v_n; end if;
  exception when others then
    begin execute 'reset role'; exception when others then null; end;
    raise;
  end;
  execute 'reset role';

  -- quem e da organizacao enxerga as suas
  perform set_config('request.jwt.claim.sub', v_dono::text, true);
  execute 'set local role authenticated';
  begin
    execute 'select string_agg(distinct organization_id::text, '','') from public.service_orders' into v_txt;
    if v_txt is distinct from v_org_a::text then
      raise exception '3: o dono enxergou O.S. de fora: %', v_txt;
    end if;
  exception when others then
    begin execute 'reset role'; exception when others then null; end;
    raise;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', '', true);

  -- ---------------------------------------------------------------- prova 4
  -- visitante sem login nao executa nada
  execute 'set local role anon';
  begin
    begin
      perform public.design_os_dos_itens_do_pedido(v_ev);
      raise exception '4: o visitante executou a funcao do tratador';
    exception when insufficient_privilege then
      null;
    end;
    begin
      perform public.eventos_tratador_do_sistema(v_ev);
      raise exception '4: o visitante executou o tratador do sistema';
    exception when insufficient_privilege then
      null;
    end;
    begin
      execute 'select count(*) from public.service_orders' into v_n;
      raise exception '4: o visitante leu a O.S. (% linhas)', v_n;
    exception when insufficient_privilege then
      null;
    end;
    begin
      execute 'insert into public.service_orders (user_id, os_number, client_name) values ($1, $2, $3)'
        using v_dono, 'OS-INVASAO', 'invasao';
      raise exception '4: o visitante abriu O.S.';
    exception when insufficient_privilege then
      null;
    end;
  exception when others then
    begin execute 'reset role'; exception when others then null; end;
    raise;
  end;
  execute 'reset role';

  select count(*) into v_n from public.service_orders where os_number = 'OS-INVASAO';
  if v_n <> 0 then raise exception '4: o visitante deixou O.S. no banco'; end if;

  raise notice 'SEGUNDO TESTE #520: PODE -- 1 O.S. por item e so uma com aviso duplicado, prazo vazio/invalido no piso, O.S. invisivel para outra organizacao e para arquivado, visitante nao executa nem le';
end
$bloco$;

rollback;