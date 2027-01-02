-- Ensaio da E343: a O.S. externa vai ao Supply completa; so a interna vai ao Fast.
--
-- Rodar SO em banco descartavel com a estrutura real e a migration
-- 20270115100000 aplicada:  psql "$URL" -v ON_ERROR_STOP=1 -f <este arquivo>
-- Tudo o que o ensaio insere volta no rollback do fim.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'dono@ensaio.invalid'),
  ('00000000-0000-4000-8000-0000000000b2', 'outro@ensaio.invalid');
insert into public.organizations (id, name, slug, created_by) values
  ('00000000-0000-4000-8000-00000000000e', 'Ensaio E343', 'ensaio-e343', '00000000-0000-4000-8000-0000000000a1');
insert into public.organization_members (organization_id, user_id, role) values
  ('00000000-0000-4000-8000-00000000000e', '00000000-0000-4000-8000-0000000000a1', 'owner')
on conflict do nothing;

-- O.S. externa completa; `n` distingue numero e item.
create function pg_temp.nova(n int, p_execucao text) returns uuid language sql as $$
  insert into public.service_orders
    (user_id, organization_id, os_number, client_name, client_company, product_name, product_sku,
     product_material, product_colors, technique, gravacao_detalhe, area_name, area_width, area_height,
     area_shape, art_colors, art_dpi, art_file, art_file_data_url, quantity, delivery_date,
     observations, mockup_image_url, identificacao_caixa, execucao, champions_pedido_id, champions_item_id)
  values
    ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000000e', 'E343-' || n,
     'Contato', 'Empresa', 'Caneca', 'SKU-1', 'Porcelana', 'Branca', 'Laser', 'Laser escuro', 'Frente',
     '5', '3', 'retangular', 'Azul, Preto', '300', 'arte.pdf', 'u/art-files/arte.pdf', 101,
     current_date + 10, 'Sem brilho', 'https://ensaio.invalid/mockup.png', 'Caixa ' || n, p_execucao,
     '00000000-0000-4000-8000-0000000000c1', gen_random_uuid())
  returning id;
$$;
create function pg_temp.fechar(p uuid) returns void language sql as $$
  update public.service_orders set status = 'pronta' where id = p;
$$;
create function pg_temp.fila(p uuid, d text) returns public.integration_queue language sql as $$
  select * from public.integration_queue
   where entity_id = p and event = 'os.closed' and destination = d;
$$;
create function pg_temp.ok(c boolean, nome text) returns void language plpgsql as $$
begin
  if c is not true then raise exception 'FALHOU: %', nome; end if;
  raise notice 'ok: %', nome;
end $$;

do $t$
declare
  a uuid; b uuid; c uuid; v uuid; q public.integration_queue; os public.service_orders;
  d jsonb; ev uuid; n int;
begin
  -- 1. externa completa: 1 ao Supply, 0 ao Fast, campo a campo
  a := pg_temp.nova(1, 'externa'); perform pg_temp.fechar(a);
  q := pg_temp.fila(a, 'supply'); d := q.payload -> 'dados';
  select * into os from public.service_orders where id = a;
  perform pg_temp.ok(q.status = 'pending', 'externa completa entra pendente para o Supply');
  perform pg_temp.ok(q.payload ->> 'origem' = 'design' and q.payload ->> 'tipo' = 'os.fechada', 'envelope que a eventos-inbox do Supply aceita');
  perform pg_temp.ok((pg_temp.fila(a, 'fast_gravacoes')).event_id is null, 'externa nao vai ao Fast');
  perform pg_temp.ok(q.payload -> 'ids' = jsonb_build_object('design_os_id', a,
    'champions_pedido_id', os.champions_pedido_id, 'champions_item_id', os.champions_item_id), 'ids do contrato');
  select count(*) into n from (values
    (d ->> 'os', os.os_number), (d ->> 'design_os_id', a::text), (d ->> 'pedido_numero', null),
    (d ->> 'execucao', os.execucao), (d ->> 'cliente_nome', os.client_name),
    (d ->> 'cliente_empresa', os.client_company), (d ->> 'produto_nome', os.product_name),
    (d ->> 'produto_sku', os.product_sku), (d ->> 'produto_material', os.product_material),
    (d ->> 'cores_produto', os.product_colors), (d ->> 'tecnica', os.technique),
    (d ->> 'gravacao_detalhe', os.gravacao_detalhe), (d #>> '{area,nome}', os.area_name),
    (d #>> '{area,largura_cm}', os.area_width), (d #>> '{area,altura_cm}', os.area_height),
    (d #>> '{area,forma}', os.area_shape), (d ->> 'cores', '["Azul", "Preto"]'),
    (d ->> 'art_dpi', os.art_dpi), (d ->> 'arte_nome', os.art_file),
    (d ->> 'arte_url', 'art-uploads/' || os.art_file_data_url), (d ->> 'mockup_url', os.mockup_image_url),
    (d ->> 'qtd_pedida', os.quantity::text), (d ->> 'prazo_entrega', os.delivery_date::text),
    (d ->> 'observacoes', os.observations), (d ->> 'identificacao_caixa', os.identificacao_caixa),
    (d ->> 'solicitante_email', 'dono@ensaio.invalid'), (d ->> 'grupo_material', 'vidro'),
    (d ->> 'grupo_producao', 'fabricado_personalizado'),
    (d #>> '{condicoes,proibido_marca_do_fornecedor}', 'true'),
    (d #>> '{condicoes,proibido_divulgar_projeto_ou_marca_do_cliente}', 'true')
  ) as x(veio, devia) where veio is distinct from devia;
  perform pg_temp.ok(n = 0, '30 campos iguais aos da O.S.');

  -- 2. interna e "nao informada": Fast, nada ao Supply; entregue externa tambem nao avisa o Fast
  b := pg_temp.nova(2, 'interna'); perform pg_temp.fechar(b);
  c := pg_temp.nova(3, null); perform pg_temp.fechar(c);
  perform pg_temp.ok((pg_temp.fila(b, 'fast_gravacoes')).status = 'pending'
    and (pg_temp.fila(b, 'supply')).event_id is null, 'interna vai so ao Fast');
  perform pg_temp.ok((pg_temp.fila(c, 'fast_gravacoes')).status = 'pending'
    and (pg_temp.fila(c, 'supply')).event_id is null, 'sem execucao segue para o Fast, como antes');
  update public.service_orders set status = 'entregue' where id = a;
  perform pg_temp.ok(not exists (select 1 from public.integration_queue
    where entity_id = a and destination = 'fast_gravacoes'), 'externa entregue nao avisa o Fast');

  -- 3. repetido: um so registro, mesmo evento_id
  ev := q.event_id;
  update public.service_orders set status = 'pronta' where id = a;
  update public.service_orders set status = 'pronta' where id = a;
  select count(*) into n from public.integration_queue where entity_id = a;
  perform pg_temp.ok(n = 1 and (pg_temp.fila(a, 'supply')).event_id = ev, 'repetido: 1 linha, mesmo evento');

  -- 4. vazio: sem arquivo (so o nome), sem prazo e sem item nao envia e diz o que falta
  v := pg_temp.nova(4, 'externa');
  update public.service_orders set art_file_data_url = null, delivery_date = null,
    champions_pedido_id = null, champions_item_id = null where id = v;
  perform pg_temp.fechar(v);
  q := pg_temp.fila(v, 'supply');
  perform pg_temp.ok(q.status = 'skipped' and q.payload = '{}'::jsonb and q.last_error =
    'falta para o Supply: arquivo_final, item_do_pedido, prazo_entrega', 'vazio: nao envia e informa');
  update public.service_orders set art_file_data_url = 'data:application/pdf;base64,AA==',
    delivery_date = current_date + 5, champions_pedido_id = gen_random_uuid(),
    champions_item_id = gen_random_uuid() where id = v;
  perform pg_temp.ok((pg_temp.fila(v, 'supply')).last_error = 'falta para o Supply: arquivo_final',
    'arquivo em base64 nao vale como arquivo final');
  update public.service_orders set art_file_data_url = 'u/art-files/final.cdr' where id = v;
  q := pg_temp.fila(v, 'supply');
  perform pg_temp.ok(q.status = 'pending' and q.payload #>> '{dados,arte_url}' = 'art-uploads/u/art-files/final.cdr',
    'completou: segue sozinha');

  -- 5. mudou antes de sair: vai o dado atual; perdeu o arquivo: nao sai; entregue nao muda
  update public.service_orders set quantity = 200, qtd_liberada = '180' where id = v;
  d := (pg_temp.fila(v, 'supply')).payload -> 'dados';
  perform pg_temp.ok(d ->> 'qtd_pedida' = '200' and d ->> 'grupo_producao' = 'gravacao_externa',
    'edicao antes do envio atualiza; qtd liberada marca peca lisa');
  update public.service_orders set mockup_image_url = null where id = v;
  perform pg_temp.ok((pg_temp.fila(v, 'supply')).status = 'skipped', 'falta que volta segura o envio');
  update public.service_orders set mockup_image_url = 'https://ensaio.invalid/m2.png' where id = v;
  update public.integration_queue set status = 'delivered' where entity_id = v;
  update public.service_orders set quantity = 300 where id = v;
  q := pg_temp.fila(v, 'supply');
  perform pg_temp.ok(q.status = 'delivered' and q.payload #>> '{dados,qtd_pedida}' = '200', 'entregue nao e reescrito');

  -- 6. interna que vira externa antes de o aviso sair: o do Fast nao sai
  update public.service_orders set execucao = 'externa' where id = b;
  perform pg_temp.ok((pg_temp.fila(b, 'fast_gravacoes')).status = 'skipped'
    and (pg_temp.fila(b, 'supply')).status = 'pending', 'virou externa: so o Supply');

  -- 7. tres itens do mesmo pedido: tres eventos, sem misturar
  for n in 11..13 loop perform pg_temp.fechar(pg_temp.nova(n, 'externa')); end loop;
  perform pg_temp.ok((
    select count(*) = 3 and count(distinct q2.payload #>> '{ids,champions_item_id}') = 3
       and bool_and(q2.payload #>> '{ids,champions_item_id}' = s.champions_item_id::text
                    and q2.payload #>> '{dados,os}' = s.os_number)
      from public.service_orders s join public.integration_queue q2 on q2.entity_id = s.id
     where s.os_number in ('E343-11', 'E343-12', 'E343-13')), '3 itens = 3 eventos');
end $t$;

-- 9. deixou de valer: interna, excluida, teste ou cancelada sai da fila do Supply
do $t$
declare
  a uuid; q public.integration_queue; s text; caso text;
begin
  -- externa -> interna antes do envio: sai do Supply e vai ao Fast; e de volta
  a := pg_temp.nova(30, 'externa'); perform pg_temp.fechar(a);
  update public.service_orders set execucao = 'interna' where id = a;
  perform pg_temp.ok((pg_temp.fila(a, 'supply')).status = 'skipped'
    and (pg_temp.fila(a, 'fast_gravacoes')).status = 'pending', 'voltou a interna: so o Fast');
  update public.service_orders set execucao = 'externa' where id = a;
  perform pg_temp.ok((pg_temp.fila(a, 'supply')).status = 'pending'
    and (pg_temp.fila(a, 'fast_gravacoes')).status = 'skipped', 'externa de novo: so o Supply');

  -- excluida, marcada de teste ou cancelada: pendente, falhada e esgotada saem
  for caso, s in
    select c, st from unnest(array['excluida', 'teste', 'cancelada']) c,
                      unnest(array['pending', 'failed', 'dead']) st
  loop
    a := pg_temp.nova(100 + (random() * 1000000)::int, 'externa'); perform pg_temp.fechar(a);
    update public.integration_queue set status = s where entity_id = a;
    if caso = 'excluida' then update public.service_orders set deleted_at = now() where id = a;
    elsif caso = 'teste' then update public.service_orders set eh_teste = true where id = a;
    else update public.service_orders set status = 'cancelada' where id = a;
    end if;
    perform pg_temp.ok((pg_temp.fila(a, 'supply')).status = 'skipped'
      and (pg_temp.fila(a, 'fast_gravacoes')).event_id is null, caso || ' com ' || s || ': fora da fila');
    -- falha atrasada e reenvio manual nao ressuscitam
    update public.integration_queue set status = 'pending' where entity_id = a;
    perform pg_temp.ok((pg_temp.fila(a, 'supply')).status = 'skipped', caso || ': nao volta a pending');
  end loop;

  -- restaurada: segue sozinha
  a := pg_temp.nova(31, 'externa'); perform pg_temp.fechar(a);
  update public.service_orders set deleted_at = now() where id = a;
  update public.service_orders set deleted_at = null where id = a;
  perform pg_temp.ok((pg_temp.fila(a, 'supply')).status = 'pending', 'restaurada volta a fila');

  -- saiu de pronta, trocou a execucao e voltou: um destino so
  a := pg_temp.nova(32, 'externa'); perform pg_temp.fechar(a);
  update public.service_orders set status = 'em_producao' where id = a;
  update public.service_orders set execucao = 'interna' where id = a;
  perform pg_temp.fechar(a);
  perform pg_temp.ok((pg_temp.fila(a, 'supply')).status = 'skipped'
    and (pg_temp.fila(a, 'fast_gravacoes')).status = 'pending', 'reaberta como interna: so o Fast');
  update public.service_orders set status = 'em_producao' where id = a;
  update public.service_orders set execucao = 'externa' where id = a;
  perform pg_temp.fechar(a);
  perform pg_temp.ok((pg_temp.fila(a, 'supply')).status = 'pending'
    and (pg_temp.fila(a, 'fast_gravacoes')).status = 'skipped', 'reaberta como externa: so o Supply');

  -- ja entregue: o registro do envio fica; interna depois disso avisa o Fast
  a := pg_temp.nova(33, 'externa'); perform pg_temp.fechar(a);
  update public.integration_queue set status = 'delivered' where entity_id = a;
  update public.service_orders set execucao = 'interna' where id = a;
  perform pg_temp.ok((pg_temp.fila(a, 'supply')).status = 'delivered'
    and (pg_temp.fila(a, 'fast_gravacoes')).status = 'skipped'
    and exists (select 1 from public.integration_queue where entity_id = a and event = 'os.revisar'),
    'entregue + interna: Supply intacto, Fast retido e registrado');
  perform set_config('request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
  perform public.requeue_integration_event((pg_temp.fila(a, 'fast_gravacoes')).event_id);
  perform set_config('request.jwt.claims', '', true);
  perform pg_temp.ok((pg_temp.fila(a, 'fast_gravacoes')).status = 'pending', 'a pessoa decide: reenvio solta');
  a := pg_temp.nova(34, 'externa'); perform pg_temp.fechar(a);
  update public.integration_queue set status = 'delivered' where entity_id = a;
  update public.service_orders set deleted_at = now() where id = a;
  perform pg_temp.ok((pg_temp.fila(a, 'supply')).status = 'delivered', 'entregue + excluida: intacto');
  a := pg_temp.nova(36, 'externa'); perform pg_temp.fechar(a);
  update public.integration_queue set status = 'delivered' where entity_id = a;
  update public.service_orders set status = 'cancelada' where id = a;
  perform pg_temp.ok((pg_temp.fila(a, 'supply')).status = 'delivered', 'entregue + cancelada: intacto');

  -- reenvio manual (o botao do painel) em O.S. cancelada: continua fora da fila
  a := pg_temp.nova(37, 'externa'); perform pg_temp.fechar(a);
  update public.service_orders set status = 'cancelada' where id = a;
  perform set_config('request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
  perform public.requeue_integration_event((pg_temp.fila(a, 'supply')).event_id);
  perform pg_temp.ok((pg_temp.fila(a, 'supply')).status = 'skipped'
    and public.integration_os_supply_envio(a) ->> 'apta' = 'false', 'reenvio de cancelada nao entra na fila');
  perform set_config('request.jwt.claims', '', true);

  -- interna com aviso ja entregue ao Fast: ida e volta nao repete
  a := pg_temp.nova(35, 'interna'); perform pg_temp.fechar(a);
  update public.integration_queue set status = 'delivered' where entity_id = a;
  update public.service_orders set execucao = 'externa' where id = a;
  update public.service_orders set execucao = 'interna' where id = a;
  perform pg_temp.ok((pg_temp.fila(a, 'fast_gravacoes')).status = 'delivered'
    and (pg_temp.fila(a, 'supply')).status = 'skipped', 'Fast entregue nao repete');
end $t$;

-- 8. sem permissao: gente de outra organizacao nao fecha, nao ve e nao gera evento
create temp table alvo as select pg_temp.nova(20, 'externa') as id;
grant select on alvo to authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000b2","role":"authenticated"}';
set local role authenticated;
do $t$
declare n int;
begin
  update public.service_orders set status = 'pronta' where id = (select id from alvo);
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALHOU: estranho alterou a O.S.'; end if;
  begin
    perform public.integration_os_supply_envio((select id from alvo));
    raise exception 'FALHOU: estranho leu o envio';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.integration_os_externa_payload(s) from public.service_orders s limit 1;
    raise exception 'FALHOU: authenticated executou a montagem do evento';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok: outra organizacao nao altera nem le o envio';
end $t$;
reset role;
select pg_temp.ok(not exists (select 1 from public.integration_queue where entity_id = (select id from alvo)),
  'sem permissao: nenhum evento');


-- ===========================================================================
-- 10. TABELA INTEIRA, em laco.
--     Situacao da O.S.: aberta, aprovada, em_producao, pronta, entregue,
--     concluida, cancelada. execucao: vazia, interna, externa. deleted_at:
--     vazio, preenchido. eh_teste: false, true. = 84 O.S. de partida.
--     Filas: supply/os.closed, fast/os.closed, fast/os.completed.
--     Estado da linha: sem, pending, envio, failed, dead, delivered, skipped.
--     Mudancas: cada situacao, cada execucao, excluir/restaurar, teste,
--     quantidade, mockup retirado, UPDATE sem mudanca, DELETE.
--     `apta` = nao excluida, nao teste e: Supply = externa em pronta, entregue
--     ou concluida; Fast os.closed = nao externa nas mesmas; Fast os.completed
--     = nao externa em entregue ou concluida. `pedido` = o conteudo enviado
--     mudou. `renasce` = O.S. em pronta (closed) ou entregue (completed) por
--     mudanca de situacao, de aptidao ou (linha skipped) de pedido. `outro` = a
--     outra porta ja recebeu. NULL = tanto faz.
-- ===========================================================================
create temp table regra (
  ordem int, antes text[], apta boolean, falta boolean, pedido boolean,
  renasce boolean, outro boolean, esperado text
) on commit drop;
insert into regra values
  ( 1, '{delivered}',               null,  null,  null,  null,  null,  'intacta'),
  ( 2, '{pending,envio,failed,dead}', false, null, null,  null,  null,  'retirada'),
  ( 3, '{pending,envio,failed,dead}', true,  true, null,  null,  null,  'falta'),
  ( 4, '{pending,envio}',           true,  false, null,  null,  null,  'viva_atual'),
  ( 5, '{failed,dead}',             true,  false, true,  null,  null,  'viva_atual'),
  ( 6, '{failed,dead}',             true,  false, false, null,  null,  'mesma_situacao_atual'),
  ( 7, '{sem,skipped}',             false, null,  null,  null,  null,  'nada'),
  ( 8, '{sem,skipped}',             true,  null,  null,  false, null,  'nada'),
  ( 9, '{sem,skipped}',             true,  true,  null,  true,  null,  'falta'),
  (10, '{sem,skipped}',             true,  false, null,  true,  true,  'retida'),
  (11, '{sem,skipped}',             true,  false, null,  true,  false, 'viva_atual');

create function pg_temp.apta(d text, e text, st text, ex text, del boolean, teste boolean)
returns boolean language sql immutable as $$
  select not del and not teste and case
    when d = 'supply' then st in ('pronta', 'entregue', 'concluida') and coalesce(ex, '') = 'externa'
    when e = 'os.closed' then st in ('pronta', 'entregue', 'concluida') and coalesce(ex, '') <> 'externa'
    else st in ('entregue', 'concluida') and coalesce(ex, '') <> 'externa' end;
$$;
-- o pedido, sem id de envelope e datas geradas
create function pg_temp.limpo(p jsonb) returns jsonb language sql immutable as $$
  select (p - 'evento_id' - 'ocorrido_em' - 'updated_at') #- '{dados,aprovado_em}';
$$;
create function pg_temp.atual(p uuid, d text) returns jsonb language sql volatile as $$
  select pg_temp.limpo(case when d = 'supply' then public.integration_os_externa_payload(s)
                            else public.integration_os_payload(s) end)
    from public.service_orders s where s.id = p;
$$;

create sequence pg_temp.n;
-- O.S. de partida + linha da fila no estado pedido, sem disparar gatilhos.
create function pg_temp.montar(st text, ex text, del boolean, teste boolean,
                               d text, e text, antes text) returns uuid language plpgsql as $$
declare a uuid; p jsonb; s public.service_orders;
begin
  perform set_config('session_replication_role', 'replica', true);
  a := pg_temp.nova(1000 + nextval('pg_temp.n')::int, ex);
  update public.service_orders
     set status = st, deleted_at = case when del then now() end, eh_teste = teste,
         updated_at = now() - interval '1 day'
   where id = a returning * into s;
  if antes <> 'sem' then
    p := case when d = 'supply' then public.integration_os_externa_payload(s)
              else public.integration_os_payload(s) end;
    insert into public.integration_queue (entity, entity_id, event, destination, payload,
      status, attempts, next_attempt_at, last_error, delivered_at, payload_em_envio)
    values ('service_order', a, e, d, p,
      case antes when 'envio' then 'pending' else antes end,
      case antes when 'envio' then 1 when 'failed' then 2 when 'dead' then 8 when 'delivered' then 1 else 0 end,
      now() + interval '1 hour',
      case when antes in ('failed', 'dead', 'skipped') then 'antes' end,
      case when antes = 'delivered' then now() end,
      case when antes = 'envio' then p end);
  end if;
  perform set_config('session_replication_role', 'origin', true);
  return a;
end $$;

create temp table falha (caso text) on commit drop;
create temp table visto (ordem int) on commit drop;

do $t$
declare
  b record; f record; m text; q text; a uuid; antes text;
  x public.service_orders; y public.service_orders;
  old_q public.integration_queue; r public.integration_queue; g record; v record;
  apt0 boolean; apt1 boolean; v_pedido boolean; v_falta boolean; v_renasce boolean; v_outro boolean;
  rev boolean; ok boolean; casos int := 0; recusas int := 0; caso text;
begin
  for b in
    select st, ex, del, teste
      from unnest(array['aberta','aprovada','em_producao','pronta','entregue','concluida','cancelada']) st,
           unnest(array[null,'interna','externa']::text[]) ex,
           unnest(array[false,true]) del, unnest(array[false,true]) teste
  loop
    for f in select * from (values
      ('supply','os.closed'), ('fast_gravacoes','os.closed'), ('fast_gravacoes','os.completed')
    ) as t(d, e) loop
      foreach antes in array array['sem','pending','envio','failed','dead','delivered','skipped'] loop
        -- "sem linha" e o mesmo cenario nas tres filas: roda uma vez.
        continue when antes = 'sem' and f.e <> 'os.completed';
        -- linha viva so existe com a O.S. apta (o resto e o laco do despachante)
        continue when antes in ('pending','envio','failed','dead')
          and not pg_temp.apta(f.d, f.e, b.st, b.ex, b.del, b.teste);
        foreach m in array array['st:aberta','st:aprovada','st:em_producao','st:pronta','st:entregue',
          'st:concluida','st:cancelada','ex:','ex:interna','ex:externa','excluir','teste','qtd',
          'mockup','toque','apagar'] loop
          continue when m = 'st:' || b.st or m = 'ex:' || coalesce(b.ex, '');
          continue when m = 'apagar' and b.del;
          a := pg_temp.montar(b.st, b.ex, b.del, b.teste, f.d, f.e, antes);
          select * into x from public.service_orders where id = a;
          select * into old_q from public.integration_queue
           where entity_id = a and destination = f.d and event = f.e;
          caso := format('%s/%s/del=%s/teste=%s fila=%s.%s antes=%s mudanca=%s',
                         b.st, b.ex, b.del, b.teste, f.d, f.e, antes, m);
          begin
            if m like 'st:%' then update public.service_orders set status = substr(m, 4) where id = a;
            elsif m like 'ex:%' then update public.service_orders set execucao = nullif(substr(m, 4), '') where id = a;
            elsif m = 'excluir' then update public.service_orders
              set deleted_at = case when deleted_at is null then now() end where id = a;
            elsif m = 'teste' then update public.service_orders set eh_teste = not eh_teste where id = a;
            elsif m = 'qtd' then update public.service_orders set quantity = 555 where id = a;
            elsif m = 'mockup' then update public.service_orders set mockup_image_url = null where id = a;
            elsif m = 'toque' then update public.service_orders set quantity = quantity where id = a;
            else delete from public.service_orders where id = a;
            end if;
          exception when check_violation then
            -- unica recusa aceita: a guarda de edicao de concluida/cancelada
            if b.st not in ('concluida','cancelada') or sqlerrm not like 'ERR_ORDER_EDIT%' then
              insert into falha values (caso || ': recusada: ' || sqlerrm);
            end if;
            recusas := recusas + 1;
            continue;
          end;
          casos := casos + 1;
          select * into y from public.service_orders where id = a;

          for g in select * from (values
            ('supply','os.closed','pronta'), ('fast_gravacoes','os.closed','pronta'),
            ('fast_gravacoes','os.completed','entregue')
          ) as t(d, e, nasce) loop
            q := case when g.d = f.d and g.e = f.e then antes else 'sem' end;
            apt0 := pg_temp.apta(g.d, g.e, x.status, x.execucao, x.deleted_at is not null, x.eh_teste);
            apt1 := y.id is not null
              and pg_temp.apta(g.d, g.e, y.status, y.execucao, y.deleted_at is not null, y.eh_teste);
            v_pedido := m in ('qtd','mockup') or (m like 'ex:%' and g.d <> 'supply');
            v_falta := g.d = 'supply' and m = 'mockup';
            v_renasce := coalesce(y.status = g.nasce, false) and case q
              when 'sem' then y.status <> x.status or (not apt0 and g.e = 'os.closed')
              else y.status <> x.status or not apt0 or v_pedido end;
            v_outro := antes = 'delivered' and g.d <> f.d;
            select * into v from regra t
             where q = any (t.antes)
               and (t.apta is null or t.apta = apt1) and (t.falta is null or t.falta = v_falta)
               and (t.pedido is null or t.pedido = v_pedido) and (t.renasce is null or t.renasce = v_renasce)
               and (t.outro is null or t.outro = v_outro)
             order by t.ordem limit 1;
            insert into visto values (v.ordem);
            select * into r from public.integration_queue
             where entity_id = a and destination = g.d and event = g.e;
            ok := case v.esperado
              when 'intacta' then r is not distinct from old_q
              when 'retirada' then r.status = 'skipped' and r.last_error is not null
              when 'falta' then r.status = 'skipped' and r.payload = '{}'::jsonb
                and r.last_error like 'falta para o Supply:%'
              when 'viva_atual' then r.status = 'pending' and pg_temp.limpo(r.payload) = pg_temp.atual(a, g.d)
              when 'mesma_situacao_atual' then r.status = old_q.status
                and pg_temp.limpo(r.payload) - 'status' = pg_temp.atual(a, g.d) - 'status'
              when 'retida' then r.status = 'skipped' and r.last_error like 'ja enviada ao outro destino%'
                and pg_temp.limpo(r.payload) = pg_temp.atual(a, g.d)
              when 'nada' then case when q = 'sem' then r.event_id is null else r is not distinct from old_q end
              end;
            -- envio no ar: o que saiu continua guardado e a tentativa nao adianta
            if q = 'envio' then
              ok := ok and r.payload_em_envio = old_q.payload and r.next_attempt_at = old_q.next_attempt_at;
            end if;
            if ok is not true then
              insert into falha values (format('%s => %s.%s esperado %s veio %s %s',
                caso, g.d, g.e, v.esperado, r.status, r.last_error));
            end if;
          end loop;

          -- registro para uma pessoa decidir
          apt0 := pg_temp.apta(f.d, f.e, x.status, x.execucao, x.deleted_at is not null, x.eh_teste);
          apt1 := y.id is not null
            and pg_temp.apta(f.d, f.e, y.status, y.execucao, y.deleted_at is not null, y.eh_teste);
          v_pedido := m in ('qtd','mockup') or (m like 'ex:%' and f.d <> 'supply');
          rev := antes = 'delivered' and (apt0 <> apt1 or v_pedido) and (not apt1 or v_pedido);
          if (select coalesce(string_agg(i.destination || ':' || i.status, ','), '')
                from public.integration_queue i where i.entity_id = a and i.event = 'os.revisar')
             <> (case when rev then f.d || ':skipped' else '' end) then
            insert into falha values (caso || ' => registro de revisao errado, esperado ' || rev);
          end if;
        end loop;
      end loop;
    end loop;
  end loop;
  raise notice 'laco da O.S.: % mudancas rodadas, % recusadas pela guarda de edicao', casos, recusas;
end $t$;

-- 11. Despachante e reenvio, em cada estado e cada O.S. (inclui linha viva de
--     O.S. que nao vale mais: envio no ar quando ela mudou, ou linha antiga).
--     entregue: nada muda. delivered: vira entregue com o que saiu e, se a
--     O.S. nao vale, registra. skipped: fica. failed/reenvio: O.S. nao apta =
--     skipped; apta = pending (failed com 8 tentativas = dead); linha skipped
--     so volta por reenvio de pessoa.
do $t$
declare
  b record; f record; antes text; ev text; a uuid; old_q public.integration_queue;
  r public.integration_queue; apt boolean; ok boolean; casos int := 0; quer text;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
  for b in
    select st, ex, del, teste
      from unnest(array['aberta','aprovada','em_producao','pronta','entregue','concluida','cancelada']) st,
           unnest(array[null,'interna','externa']::text[]) ex,
           unnest(array[false,true]) del, unnest(array[false,true]) teste
  loop
    for f in select * from (values
      ('supply','os.closed'), ('fast_gravacoes','os.closed'), ('fast_gravacoes','os.completed')
    ) as t(d, e) loop
      apt := pg_temp.apta(f.d, f.e, b.st, b.ex, b.del, b.teste);
      foreach antes in array array['pending','envio','failed','dead','delivered','skipped'] loop
        foreach ev in array array['delivered','failed','skipped','reenvio'] loop
          a := pg_temp.montar(b.st, b.ex, b.del, b.teste, f.d, f.e, antes);
          select * into old_q from public.integration_queue where entity_id = a;
          casos := casos + 1;
          if ev = 'reenvio' then
            begin
              perform public.requeue_integration_event(old_q.event_id);
            exception when raise_exception then
              if antes <> 'delivered' or sqlerrm <> 'ERR_ALREADY_DELIVERED' then raise; end if;
            end;
          else
            perform set_config('role', 'service_role', true);
            if ev = 'delivered' then perform public.mark_integration_delivered(old_q.event_id);
            elsif ev = 'failed' then perform public.mark_integration_failed(old_q.event_id, 'erro');
            else perform public.mark_integration_skipped(old_q.event_id, 'adaptador');
            end if;
            perform set_config('role', 'none', true);
          end if;
          select * into r from public.integration_queue where event_id = old_q.event_id;
          quer := case
            when antes = 'delivered' then 'intacta'
            when ev = 'delivered' then 'delivered'
            when ev = 'skipped' or not apt or (ev = 'failed' and antes = 'skipped') then 'skipped'
            when ev = 'failed' and antes = 'dead' then 'dead'
            else 'pending' end;
          ok := case quer
            when 'intacta' then r is not distinct from old_q
            when 'delivered' then r.status = 'delivered' and r.payload = old_q.payload
              and r.payload_em_envio is null
              and exists (select 1 from public.integration_queue i
                           where i.entity_id = a and i.event = 'os.revisar') = (not apt)
            else r.status = quer end;
          if ok is not true then
            insert into falha values (format('%s/%s/del=%s/teste=%s %s.%s antes=%s evento=%s esperado %s veio %s %s',
              b.st, b.ex, b.del, b.teste, f.d, f.e, antes, ev, quer, r.status, r.last_error));
          end if;
        end loop;
      end loop;
    end loop;
  end loop;
  perform set_config('request.jwt.claims', '', true);
  raise notice 'laco do despachante: % casos', casos;
end $t$;

do $t$
declare l record; n int;
begin
  select count(*) into n from falha;
  for l in select caso from falha limit 15 loop raise notice 'FALHOU: %', l.caso; end loop;
  if n > 0 then raise exception 'FALHOU: % casos da tabela', n; end if;
  select count(*) into n from regra where ordem not in (select ordem from visto);
  if n > 0 then raise exception 'FALHOU: % regras da tabela nunca exercitadas', n; end if;
  raise notice 'ok: tabela inteira (11 regras) sem divergencia';
end $t$;

rollback;
