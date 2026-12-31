-- Ensaio da E603: o item do pedido formalizado abre a O.S. de arte sozinha.
--
-- COMO RODAR (banco descartavel, nunca producao):
--   pg-descartavel subir --imagem postgres:17
--   psql < supabase/tests/preparo_ensaio_e603.sql
--   psql < supabase/migrations/20270111100000_os_do_pedido_formalizado.sql
--   psql < supabase/tests/ensaio_e603_os_do_pedido.sql
--
-- O QUE ELE PROVA:
--   1. a migration aplica sobre o schema da main (organizations SEM arquivado_em);
--   2. pedido.formalizado@2 com 2 itens abre 2 O.S. 'aberta' ja preenchidas
--      (dono = owner vivo, produto, qtd, tecnica, area, cores C2, prazo);
--   3. reprocessar nao duplica: `ja_existentes` com o mesmo os_id;
--   4. item com quantidade 0 nao abre O.S. (`quantidade_zero`);
--   5. organizacao sem membro vivo nao abre nada e o motivo volta no jsonb
--      (`organizacao_sem_membro`);
--   6. tipo desconhecido responde `{"sem_tratador": true}` e fica sem
--      processado_em, como antes da E603;
--   7. fechar a O.S. (status aprovada) publica `os.fechada` com `cores` em
--      array (["Azul","Vermelho"]), sem repetir e sem vazio;
--   8. O.S. sem arte continua indo para evento_publicacao_falha (`arte_ausente`).
--
-- Tudo roda num bloco unico; ao final tudo que o ensaio inseriu volta (rollback).
do $bloco$
declare
  v_org      uuid;
  v_owner    uuid := '00000000-0000-0000-0000-0000000000a1';
  v_owner2   uuid := '00000000-0000-0000-0000-0000000000a2';
  v_pedido   uuid := gen_random_uuid();
  v_item1    uuid := gen_random_uuid();
  v_item2    uuid := gen_random_uuid();
  v_item3    uuid := gen_random_uuid();
  v_ev       uuid;
  v_ret      jsonb;
  v_os       public.service_orders;
  v_n        int;
  v_cor      jsonb;
begin
  -- 1. estado base: organizacao com dois membros vivos (owner + designer)
  --    e um membro arquivado (nao pode ser escolhido como dono).
  insert into public.organizations (id, name, slug)
  values (gen_random_uuid(), 'Promo Design', 'promo-design') returning id into v_org;
  insert into public.organization_members (organization_id, user_id, role) values
    (v_org, v_owner, 'owner'),
    (v_org, v_owner2, 'designer'),
    (v_org, '00000000-0000-0000-0000-0000000000a3', 'owner');
  update public.organization_members set arquivado_em = now()
   where user_id = '00000000-0000-0000-0000-0000000000a3';

  -- 2. pedido.formalizado@2 com 2 itens + 1 item de quantidade zero.
  v_ev := gen_random_uuid();
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (v_ev, 'pedido.formalizado@2', 'Promo_Champions_V2.1', now(),
    jsonb_build_object('champions_pedido_id', v_pedido::text,
                       'singu_empresa_id', '00000000-0000-0000-0000-00000000e001',
                       'singu_contato_id', '00000000-0000-0000-0000-00000000c001',
                       'dp_colaborador_id', '00000000-0000-0000-0000-00000000d001'),
    jsonb_build_object(
      'numero', 'PED-2027-0042',
      'formalizado_em', '2027-01-15T12:00:00Z',
      'meio', 'whatsapp', 'tipo', 'brinde', 'valor_total', 1234.56,
      'cliente', jsonb_build_object('razao_social', 'ACME LTDA', 'nome_fantasia', 'ACME'),
      'prazo', jsonb_build_object('entrega_prometida_ate', '2027-02-10T00:00:00Z', 'prioridade', 'normal'),
      'entregas', '[]'::jsonb,
      'itens', jsonb_build_array(
        jsonb_build_object('champions_item_id', v_item1::text, 'gifts_produto_id', 'P1',
          'nome', 'Caneca 325ml', 'fornecimento', 'estoque', 'quantidade', 50, 'valor_unitario', 12.5,
          'sku', 'CAN-325', 'cor', 'Azul', 'tamanho', 'unico',
          'personalizacoes', jsonb_build_array(
            jsonb_build_object('tecnica', 'Laser', 'local', 'Frente', 'cores', 2, 'quantidade', 50))),
        jsonb_build_object('champions_item_id', v_item2::text, 'gifts_produto_id', 'P2',
          'nome', 'Squeeze 500ml', 'fornecimento', 'compra', 'quantidade', 25.4, 'valor_unitario', 30,
          'cliente_aprova_primeira_peca', true,
          'personalizacoes', jsonb_build_array(
            jsonb_build_object('tecnica', 'UV Digital', 'local', 'Corpo', 'cores', 1, 'quantidade', 24),
            jsonb_build_object('tecnica', 'Laser', 'local', 'Tampa', 'cores', 1, 'quantidade', 25))),
        jsonb_build_object('champions_item_id', v_item3::text, 'gifts_produto_id', 'P3',
          'nome', 'Brinde Devolvido', 'fornecimento', 'estoque', 'quantidade', 0, 'valor_unitario', 1)
      )));
  v_ret := public.evento_inbox_processar(v_ev, null);
  if v_ret is null then
    raise exception '2: tratador deu erro: %', (select erro from public.evento_inbox_erros where evento_id = v_ev);
  end if;
  if (v_ret ->> 'tratador') is distinct from 'design_os_dos_itens_do_pedido' then
    raise exception '2: tratador errado: %', v_ret;
  end if;
  if jsonb_array_length(v_ret -> 'abertas') <> 2 then
    raise exception '2: deveria abrir 2 O.S., abriu %: %', jsonb_array_length(v_ret -> 'abertas'), v_ret;
  end if;
  if (v_ret -> 'motivo') <> 'null'::jsonb then
    raise exception '2: motivo deveria ser null, veio %', v_ret -> 'motivo';
  end if;
  if jsonb_array_length(v_ret -> 'ignorados') <> 1
     or (v_ret -> 'ignorados' -> 0 ->> 'motivo') <> 'quantidade_zero' then
    raise exception '2: item de quantidade zero deveria ser ignorado: %', v_ret -> 'ignorados';
  end if;

  select * into v_os from public.service_orders where champions_item_id = v_item1;
  if not found then raise exception '2: O.S. do item 1 nao nasceu'; end if;
  if v_os.user_id <> v_owner then raise exception '2: dono deveria ser owner (% veio %)', v_owner, v_os.user_id; end if;
  if v_os.status <> 'aberta' then raise exception '2: status %', v_os.status; end if;
  if v_os.product_name <> 'Caneca 325ml' then raise exception '2: produto %', v_os.product_name; end if;
  if coalesce(v_os.product_sku, '') <> 'CAN-325' then raise exception '2: sku %', v_os.product_sku; end if;
  if v_os.quantity <> 50 then raise exception '2: qtd %', v_os.quantity; end if;
  if v_os.technique <> 'Laser' then raise exception '2: tecnica %', v_os.technique; end if;
  if v_os.area_name <> 'Frente' then raise exception '2: area %', v_os.area_name; end if;
  if coalesce(v_os.art_colors, '') <> 'C2' then raise exception '2: cores %', v_os.art_colors; end if;
  if v_os.organization_id is distinct from v_org then raise exception '2: org %', v_os.organization_id; end if;
  if v_os.champions_pedido_id <> v_pedido then raise exception '2: pedido vinculo %', v_os.champions_pedido_id; end if;
  if v_os.client_name <> 'ACME' then raise exception '2: cliente %', v_os.client_name; end if;
  if v_os.delivery_date is distinct from date '2027-02-10' then raise exception '2: prazo %', v_os.delivery_date; end if;

  select * into v_os from public.service_orders where champions_item_id = v_item2;
  if not found then raise exception '2: O.S. do item 2 nao nasceu'; end if;
  if v_os.quantity <> 26 then raise exception '2: qtd do item 2 arredonda para cima: %', v_os.quantity; end if;
  if v_os.technique <> 'UV Digital' then raise exception '2: tecnica do item 2 %', v_os.technique; end if;
  if coalesce(v_os.observations, '') not like '%Cliente aprova a primeira peca%' then
    raise exception '2: observacoes sem a aprovacao da 1a peca: %', v_os.observations;
  end if;

  select count(*) into v_n from public.service_orders where champions_item_id = v_item3;
  if v_n <> 0 then raise exception '2: item de quantidade zero abriu O.S.'; end if;
  if (select motivo from public.evento_inbox where evento_id = v_ev) is not null then
    raise exception '2: o evento tratado ficou com motivo';
  end if;

  -- 3. reprocessar: nada duplica; os mesmos ids voltam como ja_existentes.
  update public.evento_inbox set processado_em = null where evento_id = v_ev;
  v_ret := public.evento_inbox_processar(v_ev, null);
  if jsonb_array_length(v_ret -> 'abertas') <> 0 then
    raise exception '3: reprocessar abriu % O.S. novas', jsonb_array_length(v_ret -> 'abertas');
  end if;
  if jsonb_array_length(v_ret -> 'ja_existentes') <> 2 then
    raise exception '3: reprocessar deveria devolver 2 ja_existentes: %', v_ret -> 'ja_existentes';
  end if;
  select count(*) into v_n from public.service_orders where champions_item_id in (v_item1, v_item2);
  if v_n <> 2 then raise exception '3: duplicou O.S. (% linhas)', v_n; end if;

  -- 4. organizacao sem membro vivo: nenhuma O.S. nasce e o motivo volta.
  update public.organization_members set arquivado_em = now()
   where organization_id = v_org and arquivado_em is null;
  v_ev := gen_random_uuid();
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (v_ev, 'pedido.formalizado@2', 'Promo_Champions_V2.1', now(),
    jsonb_build_object('champions_pedido_id', gen_random_uuid()::text),
    jsonb_build_object('itens', jsonb_build_array(
      jsonb_build_object('champions_item_id', gen_random_uuid()::text, 'nome', 'Sem dono',
                         'fornecimento', 'estoque', 'quantidade', 5, 'valor_unitario', 1))));
  v_ret := public.evento_inbox_processar(v_ev, null);
  if (v_ret ->> 'motivo') is distinct from 'organizacao_sem_membro' then
    raise exception '4: motivo deveria ser organizacao_sem_membro: %', v_ret -> 'motivo';
  end if;
  if coalesce((v_ret ->> 'sem_dono')::boolean, false) is not true then
    raise exception '4: o retorno deveria marcar sem_dono = true: %', v_ret;
  end if;
  if (select processado_em from public.evento_inbox where evento_id = v_ev) is null then
    raise exception '4: evento sem dono deveria ficar guardado para nova tentativa';
  end if;
  update public.evento_inbox set processado_em = null, motivo = null where evento_id = v_ev;
  update public.organization_members set arquivado_em = null
   where organization_id = v_org and user_id in (v_owner, v_owner2);

  -- 5. tipo desconhecido: continua guardado, sem tratador, sem processado_em.
  v_ev := gen_random_uuid();
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (v_ev, 'outro.evento@1', 'Promo_Champions_V2.1', now(), '{}'::jsonb, '{}'::jsonb);
  v_ret := public.evento_inbox_processar(v_ev, null);
  if coalesce((v_ret ->> 'sem_tratador')::boolean, false) is not true then
    raise exception '5: tipo desconhecido deveria responder sem_tratador: %', v_ret;
  end if;
  if (select motivo from public.evento_inbox where evento_id = v_ev) is distinct from 'sem_tratador'
     or (select processado_em from public.evento_inbox where evento_id = v_ev) is not null then
    raise exception '5: tipo desconhecido mexeu no carimbo';
  end if;
  update public.evento_inbox set motivo = null where evento_id = v_ev;  -- limpa rastro do 5

  -- 6. agora o direito: O.S. do item 1 ganha arte + vinculo e fecha -> publica.
  insert into public.evento_destinos (nome, url, tipos, segredo_env, nome_chave)
  values ('design.os-fechada', 'https://exemplo.invalid/fast/webhooks/design', array['os.fechada'], 'FAST_WEBHOOK_SECRET', 'X-Webhook-Secret');
  update public.service_orders
     set art_file = 'data:image/png;base64,ENSAIO_E603',
         mockup_image_url = 'data:image/png;base64,MOCKUP_E603',
         art_colors = 'Azul, Vermelho ,Azul',
         status = 'aprovada'
   where champions_item_id = v_item1;

  select count(*) into v_n from public.outbox where tipo = 'os.fechada';
  if v_n <> 1 then raise exception '6: os.fechada NAO foi publicado (% linhas na outbox)', v_n; end if;
  select dados, ids into v_cor, v_ret from public.outbox where tipo = 'os.fechada' limit 1;
  if v_cor -> 'cores' <> '["Azul","Vermelho"]'::jsonb then
    raise exception '6: cores deveriam ser ["Azul","Vermelho"] e vieram %', v_cor -> 'cores';
  end if;
  if (v_cor ->> 'arte_url') <> 'data:image/png;base64,ENSAIO_E603' then raise exception '6: arte_url %', v_cor ->> 'arte_url'; end if;
  if (v_cor ->> 'mockup_url') <> 'data:image/png;base64,MOCKUP_E603' then raise exception '6: mockup_url %', v_cor ->> 'mockup_url'; end if;
  if (v_ret ->> 'champions_item_id') <> v_item1::text or (v_ret ->> 'design_os_id') is null then
    raise exception '6: ids do evento %', v_ret;
  end if;
  select count(*) into v_n from public.outbox_entregas e join public.outbox o on o.evento_id = e.evento_id
   where o.tipo = 'os.fechada' and e.destino = 'design.os-fechada';
  if v_n <> 1 then raise exception '6: entrega do os.fechada (%)', v_n; end if;

  -- 7. O.S. sem arte: fecha e vai para falha com `arte_ausente` (nada na outbox).
  update public.service_orders set status = 'aprovada' where champions_item_id = v_item2;
  select count(*) into v_n from public.evento_publicacao_falha
   where tipo = 'os.fechada' and motivo = 'arte_ausente';
  if v_n <> 1 then raise exception '7: O.S. sem arte deveria registrar arte_ausente (% linhas)', v_n; end if;
  select count(*) into v_n from public.outbox o
    join public.evento_publicacao_falha f on f.ids ->> 'design_os_id' = o.ids ->> 'design_os_id'
   where o.tipo = 'os.fechada' and f.motivo = 'arte_ausente';
  if v_n <> 0 then raise exception '7: O.S. sem arte nao pode ir para a outbox'; end if;

  raise notice 'ensaio E603: 7 verificacoes ok (2 O.S. abertas, idempotente, sem_tratador, cores em array)';

  -- Banco de ensaio nao guarda dado de ensaio.
  raise exception using errcode = 'P0001', message = '__rollback_ensaio__';
exception when others then
  if sqlerrm = '__rollback_ensaio__' then
    return;
  end if;
  raise;
end;
$bloco$;
