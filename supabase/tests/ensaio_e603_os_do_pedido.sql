-- Ensaio da E603: o item do pedido formalizado abre a O.S. de arte sozinha.
--
-- COMO RODAR (banco descartavel, nunca producao). A ordem importa: sao as
-- proprias migrations da main, e o preparo so cria as tabelas/colunas base.
-- Copiar funcao para dentro do preparo foi o que escondeu a quebra (E603,
-- devolucao 4): o ensaio passava com uma copia e o caminho real estava morto.
--
--   pg-descartavel subir --imagem postgres:17
--   psql < supabase/tests/preparo_ensaio_e603.sql
--   psql < supabase/migrations/20261125120000_integration_multi_destino.sql   (para no mockup_drafts: tabela do front, fora deste caminho)
--   psql < supabase/migrations/20261127020000_mapa_tecnicas_editavel.sql
--   psql < supabase/migrations/20261231120000_os_fechada_no_barramento.sql   (cria trg_os_fechada_publicar)
--   psql < supabase/migrations/20270105110000_arte_ausente_nao_fica_perdida.sql   (cria design_os_fechada_tentar_publicar(uuid))
--   psql < supabase/migrations/20270105170000_falha_de_os_volta_para_a_fila.sql
--   psql < supabase/migrations/20270108100000_job_do_fast_leva_arte_e_mockup.sql
--   psql < supabase/migrations/20270111100000_os_do_pedido_formalizado.sql
--   psql < supabase/migrations/20270112100000_cores_do_evento_em_lista.sql
--   psql < supabase/migrations/20270113100000_os_fechada_so_com_ids_do_contrato.sql
--   psql < supabase/tests/ensaio_e603_os_do_pedido.sql
--
-- Ao final, as 10 funcoes do caminho tem de bater com producao (len/md5):
--   design_os_fechada_falta(service_orders)          506/18bc2eaa
--   design_os_fechada_dados(service_orders)         1530/21cf061b
--   design_os_fechada_tentar_publicar(text)         3885/069d048d
--   design_os_fechada_tentar_publicar(uuid)          343/46755599
--   tg_os_fechada_arte_chegou()                      832/d1ad2793
--   tg_os_fechada_publicar()                        1557/8f8250e4
--   integration_os_cores(text)                       264/48c080fc
--   integration_os_payload(service_orders)          1699/814c7976
--   design_os_dos_itens_do_pedido(uuid)            11878/6e4c5455
--   eventos_tratador_do_sistema(uuid)                426/07f72150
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
--   8. O.S. sem arte continua indo para evento_publicacao_falha (`arte_ausente`);
--   9. O.S. sem cor NAO publica (falha `cores_ausentes` na chave
--      `os:<id>:v<lock>`); a cor que chega depois republica a mesma chave pela
--      versao uuid de design_os_fechada_tentar_publicar (20270105110000);
--  10. `ids` do os.fechada so com os ids do contrato os.fechada@1 (sem os_number/pedido_numero).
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
  v_os_id    uuid;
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
  -- sem_dono volta como lista de itens (cada um com motivo), nao booleano
  if jsonb_typeof(v_ret -> 'sem_dono') <> 'array'
     or jsonb_array_length(v_ret -> 'sem_dono') <> 1
     or (v_ret -> 'sem_dono' -> 0 ->> 'motivo') is distinct from 'organizacao_sem_membro' then
    raise exception '4: sem_dono deveria ser a lista de itens sem dono: %', v_ret -> 'sem_dono';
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
  -- 8 e 9. os defeitos que o bloco original acima deixava passar
  declare
  v_owner  uuid := '00000000-0000-0000-0000-0000000000c1';
  v_org    uuid;
  v_ev     uuid;
  v_ret    jsonb;
  v_os     public.service_orders;
  v_os_id  uuid;
  v_cor    jsonb;
  begin
  raise notice '9.1: cor vazia -> null';
  if public.design_os_cores_em_lista(null) is not null
     or public.design_os_cores_em_lista('') is not null
     or public.design_os_cores_em_lista(' , ,') is not null then
    raise exception '9.1: cor vazia deveria ser null';
  end if;
  if public.design_os_cores_em_lista('Azul,  vermelho,Azul') <> '["Azul","vermelho"]'::jsonb then
    raise exception '9.1: lista com repeticao/vazio: %', public.design_os_cores_em_lista('Azul,  vermelho,Azul');
  end if;
  v_cor := public.design_os_fechada_dados(jsonb_populate_record(null::public.service_orders,
             jsonb_build_object('art_colors', ' , ,', 'os_number', 'OS-9', 'quantity', 1)));
  if v_cor ? 'cores' then raise exception '9.1: payload de O.S. sem cor levou cores = %', v_cor -> 'cores'; end if;
  v_cor := public.design_os_fechada_dados(jsonb_populate_record(null::public.service_orders,
             jsonb_build_object('art_colors', 'C2', 'os_number', 'OS-9', 'quantity', 1)));
  if v_cor -> 'cores' <> '["C2"]'::jsonb then raise exception '9.1: payload de O.S. com cor: %', v_cor -> 'cores'; end if;

  insert into public.organizations (id, name, slug)
  values (gen_random_uuid(), 'Promo Design 9', 'promo-design-9-' || substr(gen_random_uuid()::text, 1, 8))
  returning id into v_org;
  insert into public.organization_members (organization_id, user_id, role) values (v_org, v_owner, 'owner');

  raise notice '9.2 / 9.3: cores das duas personalizacoes e o prazo do texto';
  v_ev := gen_random_uuid();
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (v_ev, 'pedido.formalizado@2', 'Promo_Champions_V2.1', now(),
    jsonb_build_object('champions_pedido_id', '00000000-0000-4000-8000-0000000000a9'),
    jsonb_build_object('numero', 'PED-9',
      'prazo', jsonb_build_object('entrega_prometida_ate', '2027-02-15T00:00:00Z'),
      'itens', jsonb_build_array(jsonb_build_object('champions_item_id', '00000000-0000-4000-8000-0000000000b9',
        'nome', 'Caneca', 'fornecimento', 'estoque', 'quantidade', 10, 'valor_unitario', 1,
        'personalizacoes', jsonb_build_array(
          jsonb_build_object('tecnica', 'Silk', 'local', 'Frente', 'cores', 2, 'prazo', '2027-02-25'),
          jsonb_build_object('tecnica', 'Bordado', 'local', 'Verso', 'cores', 3, 'prazo', '2027-02-28'))))));
  update public.evento_inbox set processado_em = null, motivo = null where evento_id = v_ev;
  v_ret := public.evento_inbox_processar(v_ev, null);
  select * into v_os from public.service_orders where champions_item_id = '00000000-0000-4000-8000-0000000000b9';
  if not found then raise exception '9.2: O.S. do pedido nao nasceu: %', v_ret; end if;
  if position('Frente em C2 cores' in v_os.observations) = 0
     or position('Verso em C3 cores' in v_os.observations) = 0 then
    raise exception '9.2: cores das personalizacoes: %', v_os.observations;
  end if;
  -- 25/02 e o prazo da arte (o da 1a personalizacao); 15/02 e a entrega.
  -- Antes o texto dizia 24/02, um dia antes, por causa do fuso na conversao.
  -- no dia: meia-noite de Sao Paulo, que em UTC cai as 03:00 do mesmo dia.
  if (v_ret -> 'abertas' -> 0 ->> 'prazo_da_arte')::timestamptz is distinct from
     ((date '2027-02-25'::timestamp) at time zone 'America/Sao_Paulo') then
    raise exception '9.3: prazo_da_arte: %', v_ret -> 'abertas' -> 0 ->> 'prazo_da_arte';
  end if;

  if v_os.observations not like '%Prazo da arte: 25/02/2027%' then
    raise exception '9.3: texto do prazo: %', v_os.observations;
  end if;
  if v_os.delivery_date is distinct from date '2027-02-15' then raise exception '9.3: entrega %', v_os.delivery_date; end if;

  raise notice '9.4: item sem vinculo entra em ignorados';
  v_ev := gen_random_uuid();
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (v_ev, 'pedido.formalizado@2', 'Promo_Champions_V2.1', now(),
    jsonb_build_object('champions_pedido_id', '00000000-0000-4000-8000-0000000000aa'),
    jsonb_build_object('itens', jsonb_build_array(jsonb_build_object(
      'nome', 'Caneca sem vinculo', 'fornecimento', 'estoque', 'quantidade', 5, 'valor_unitario', 1))));
  update public.evento_inbox set processado_em = null, motivo = null where evento_id = v_ev;
  v_ret := public.evento_inbox_processar(v_ev, null);
  if (v_ret -> 'ignorados' -> 0 ->> 'motivo') is distinct from 'sem_champions_item_id'
     or (v_ret -> 'ignorados' -> 0 ->> 'nome') is distinct from 'Caneca sem vinculo' then
    raise exception '9.4: item sem vinculo deveria estar em ignorados: %', v_ret -> 'ignorados';
  end if;

  raise notice '9.5: pedido sem itens falha e fica registrado';
  v_ev := gen_random_uuid();
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (v_ev, 'pedido.formalizado@2', 'Promo_Champions_V2.1', now(), '{}'::jsonb,
          jsonb_build_object('numero', 'PED-SEM-ITENS'));
  if public.evento_inbox_processar(v_ev, null) is not null then
    raise exception '9.5: pedido sem itens deveria falhar';
  end if;
  if not exists (select 1 from public.evento_inbox_erros where evento_id = v_ev and resolvido_em is null) then
    raise exception '9.5: falha do pedido sem itens nao foi registrada';
  end if;

  raise notice '9.6: item sem dono devolve a lista e o evento fica guardado';
  -- so o dono desta organizacao e o dono vivo: os demais membros antigos ficam
  -- arquivados para o tratamento cair nesta organizacao
  update public.organization_members set arquivado_em = now() where arquivado_em is null;
  update public.organization_members set arquivado_em = now()
   where organization_id = v_org and user_id = v_owner;
  v_ev := gen_random_uuid();
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (v_ev, 'pedido.formalizado@2', 'Promo_Champions_V2.1', now(),
    jsonb_build_object('champions_pedido_id', '00000000-0000-4000-8000-0000000000ab'),
    jsonb_build_object('itens', jsonb_build_array(jsonb_build_object(
      'champions_item_id', '00000000-0000-4000-8000-0000000000ba',
      'nome', 'Caneca', 'fornecimento', 'estoque', 'quantidade', 5, 'valor_unitario', 1))));
  -- o gatilho da inbox ja processou a linha no INSERT: zera o carimbo para
  -- chamar o tratador de novo
  update public.evento_inbox set processado_em = null, motivo = null where evento_id = v_ev;
  v_ret := public.evento_inbox_processar(v_ev, null);
  if (v_ret ->> 'motivo') is distinct from 'organizacao_sem_membro' then
    raise exception '9.6: motivo: % (retorno: %)', coalesce(v_ret ->> 'motivo','null'), left(v_ret::text, 400);
  end if;
  if jsonb_typeof(v_ret -> 'sem_dono') <> 'array'
     or (v_ret -> 'sem_dono' -> 0 ->> 'champions_item_id') is distinct from '00000000-0000-4000-8000-0000000000ba'
     or (v_ret -> 'sem_dono' -> 0 ->> 'motivo') is distinct from 'organizacao_sem_membro' then
    raise exception '9.6: sem_dono deveria trazer o item: %', v_ret -> 'sem_dono';
  end if;
  end;

  -- 8. SEM cor: o contrato os.fechada@1 exige `cores` com pelo menos 1 item, e
  -- depois da guarda de cor (20270112100000) a O.S. sem cor NAO publica: fica
  -- com falha aberta `cores_ausentes` na chave `os:<id>:v<lock_version>`. A cor
  -- chegando depois, o gatilho trg_os_fechada_arte_chegou republica sozinho a
  -- MESMA chave (uma linha a mais, nunca duas).
  raise notice '8: O.S. sem cor nao publica e a cor que chega depois republica';
  v_ev := gen_random_uuid();
  insert into public.service_orders (user_id, organization_id, os_number, client_name, product_name, status,
                                     champions_pedido_id, champions_item_id, art_colors, art_file, mockup_image_url)
  values (v_owner, v_org, 'OS-ENSAIO-SEM-COR-' || left(v_ev::text, 8), 'ACME', 'Caneca', 'aberta',
          gen_random_uuid(), gen_random_uuid(), null, 'data:image/png;base64,SEM_COR', 'data:image/png;base64,SEM_COR')
  returning id into v_os_id;
  update public.service_orders set status = 'aprovada' where id = v_os_id;
  select count(*) into v_n from public.outbox where tipo = 'os.fechada' and ids ->> 'design_os_id' = v_os_id::text;
  if v_n <> 0 then raise exception '8: O.S. sem cor publicou % linha(s) na outbox', v_n; end if;
  select count(*) into v_n from public.evento_publicacao_falha
   where tipo = 'os.fechada' and motivo = 'cores_ausentes'
     and chave_negocio = 'os:' || v_os_id || ':v' || (select lock_version from public.service_orders where id = v_os_id);
  if v_n <> 1 then raise exception '8: falta cores_ausentes na chave da O.S. (% linhas)', v_n; end if;

  update public.service_orders set art_colors = 'Azul' where id = v_os_id;
  select count(*) into v_n from public.outbox where tipo = 'os.fechada' and ids ->> 'design_os_id' = v_os_id::text;
  if v_n <> 1 then raise exception '8: a cor que chega depois deveria publicar 1 linha na outbox (% linhas)', v_n; end if;
  select dados into v_cor from public.outbox where tipo = 'os.fechada' and ids ->> 'design_os_id' = v_os_id::text;
  if v_cor -> 'cores' <> '["Azul"]'::jsonb then raise exception '8: cores da republicacao: %', v_cor -> 'cores'; end if;
  if coalesce(v_cor ->> 'arte_url', '') = '' then raise exception '8: payload sem arte_url'; end if;
  select count(*) into v_n from public.evento_publicacao_falha
   where tipo = 'os.fechada' and chave_negocio like 'os:' || v_os_id || ':v%' and republicado_em is not null;
  if v_n <> 1 then raise exception '8: a falha da O.S. deveria ficar marcada como republicada (% linhas)', v_n; end if;

  -- 10. (conserto do contrato) A O.S. nascida do pedido formalizado, fechada
  -- com arte, mockup e cores, publica `os.fechada` cujo `ids` so tem os campos
  -- do contrato os.fechada@1 (design_os_id, champions_pedido_id,
  -- champions_item_id): sem `os_number` e sem `pedido_numero` (esses ficam em
  -- `dados.pedido_numero`). A prova contra o contrato em si e feita fora
  -- (validarContrato); aqui garante-se o formato gravado no outbox.
  v_ev := gen_random_uuid();
  insert into public.service_orders (user_id, organization_id, os_number, client_name, product_name, status,
                                     champions_pedido_id, champions_item_id, art_colors, art_file, mockup_image_url)
  values (v_owner, v_org, 'OS-ENSAIO-IDS-' || left(v_ev::text, 8), 'ACME', 'Caneca', 'aberta',
          gen_random_uuid(), gen_random_uuid(), 'Azul, Vermelho', 'data:image/png;base64,ARTE_IDS', 'data:image/png;base64,MOCK_IDS')
  returning id into v_os_id;
  update public.service_orders set status = 'aprovada' where id = v_os_id;
  select ids, dados into v_ret, v_cor from public.outbox
   where tipo = 'os.fechada' and ids ->> 'design_os_id' = v_os_id::text;
  if not found then raise exception '10: os.fechada da O.S. com ids do contrato nao foi publicado'; end if;
  if v_ret ? 'os_number' or v_ret ? 'pedido_numero' then
    raise exception '10: ids do os.fechada ainda leva campo fora do contrato: %', v_ret;
  end if;
  if coalesce(v_ret ->> 'champions_pedido_id', '') = '' or coalesce(v_ret ->> 'champions_item_id', '') = '' then
    raise exception '10: ids do os.fechada sem os dois ids do pedido: %', v_ret;
  end if;
  if (v_cor ->> 'pedido_numero') is null or (v_cor -> 'cores') <> '["Azul","Vermelho"]'::jsonb then
    raise exception '10: dados do os.fechada sem pedido_numero/cores: %', v_cor;
  end if;

  raise notice 'ensaio E603: 13 verificacoes ok (2 O.S. do pedido, idempotente, sem_tratador, cores em array, sem arte -> arte_ausente, sem cor -> nao publica e republica com a cor, personalizacoes, prazo, ignorados, sem itens, sem_dono, ids do contrato)';

  -- Banco de ensaio nao guarda dado de ensaio.
  raise exception using errcode = 'P0001', message = '__rollback_ensaio__';
exception when others then
  if sqlerrm = '__rollback_ensaio__' then
    return;
  end if;
  raise;
end;
$bloco$;
