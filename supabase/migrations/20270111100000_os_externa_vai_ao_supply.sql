-- ============================================================================
-- E343: a O.S. de execucao EXTERNA vai ao Supply com todas as caracteristicas
-- do produto (envelope os.fechada@1 do kit promo-tarefas -> tarefas-inbox).
--
-- CAUSA
--   Desde 20261203160000 (PND-10) o gatilho tg_os_integration_enqueue so enxerga
--   o Fast: toda O.S. `pronta` vira `os.closed` para fast_gravacoes, qualquer que
--   seja a execucao. `execucao` nasceu em 20261228000000 depois do PND-10, e a
--   peca fabricada/gravadora (execucao = 'externa') nunca chegava ao Supply.
--
-- O QUE MUDA
--   1. `integration_os_externa_faltas(_os)` e a UNICA guarda do que falta para a
--      O.S. externa ir ao Supply. Codigos estaveis espelhados em
--      src/features/service-orders/lib/envio-supply.ts (rotulos PT-BR na tela).
--   2. `integration_os_externa_payload(_os)` monta o envelope do kit
--      { evento_id, tipo: 'os.fechada', versao: 1, origem: 'Promo_Design_V2',
--      ocorrido_em, ids: { design_os_id, champions_pedido_id, champions_item_id },
--      dados: { ...caracteristicas... } }.
--   3. `tg_os_integration_enqueue()` (mesmo trigger trg_os_integration_enqueue):
--      - `pronta` + execucao 'externa' -> SO ao Supply (`integration_queue`,
--        destino 'supply', evento 'os.closed'); NADA para o Fast;
--      - `pronta` + interna/nao informada -> Fast como antes;
--      - `entregue` + interna/nao informada -> Fast como antes; externa nao
--        gera evento para o Fast.
--      A UNIQUE (entity, entity_id, event, destination) + ON CONFLICT de
--      `integration_enqueue` garantem UM evento por O.S. mesmo em repeticao ou
--      corrida; cada O.S. tem o seu (3 itens externos = 3 eventos).
--   4. A O.S. externa `pronta` que ainda nao tem o que o Supply exige nao e
--      enfileirada: a fila guarda a linha `skipped` com
--      last_error = 'falta para o Supply: <codigos>' e o painel da O.S. mostra o
--      que falta. Quando o que falta chega (UPDATE que muda arquivo, mockup,
--      cores, itens do pedido, entrega, execucao ou texto com status pronta)
--      o gatilho reavalia e troca a linha para 'pending'.
--   5. `integration_os_supply_envio(_os_id)` devolve a situacao do envio ao
--      painel (security definer; so dono ou membro da organizacao da O.S.).
--
-- NAO MUDA
--   - A quantidade vai como pedida (qtd_pedida) + grupo_material ('vidro' para
--     vidro/porcelana -> 3%, senao 2%) + grupo_producao ('gravacao_externa'
--     para peca lisa, que usa a qtd_liberada da triagem). Nada de acrescimo e
--     pre-aplicado: quem arredonda para cima e aplica o acrescimo e o Supply
--     (trigger quantidade_a_comprar). O adapter resolve a quantidade efetiva.
--   - O gatilho de fechamento (barramento os.fechada -> tela de jobs) e outro
--     caminho (outbox) e continua igual.
--   - O payload das O.S. internas continua `integration_os_payload`.
--   - Clausulas de marca/divulgacao/defeito e ficha de campos: o material da
--     ordem E343 nao traz o texto; nada foi inventado (ver PR).
--
-- IMPACTO EM PRODUCAO
--   DDL em producao: PR aguardando o dono. Idempotente (create or replace,
--   create or replace trigger, drop policy if exists). O reparo das linhas
--   'supply' pendentes antigas (formato receive-os-sync, sem `tipo`) ignora as
--   novas, que sempre tem `tipo`.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Guarda unica: o que falta para a O.S. externa ir ao Supply.
-- ---------------------------------------------------------------------------
create or replace function public.integration_os_externa_faltas(_os public.service_orders)
returns text[]
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce(array_agg(f.codigo order by f.ordem), '{}'::text[])
    from (
      select c.ord, c.codigo
        from (values
          (1, 'arquivo_final'),
          (2, 'mockup'),
          (3, 'cores_da_arte'),
          (4, 'item_do_pedido'),
          (5, 'produto'),
          (6, 'quantidade'),
          (7, 'prazo_entrega'),
          (8, 'os_number'),
          (9, 'tecnica')
        ) as c(ord, codigo)
       where
         (c.codigo = 'arquivo_final'
           and coalesce(nullif(_os.art_file, ''), nullif(_os.art_file_data_url, '')) is null
           and _os.art_asset_id is null)
         or (c.codigo = 'mockup' and coalesce(nullif(_os.mockup_image_url, ''), '') = '')
         or (c.codigo = 'cores_da_arte'
           and coalesce(public.integration_os_cores(_os.art_colors), '[]'::jsonb) = '[]'::jsonb)
         or (c.codigo = 'item_do_pedido'
           and (_os.champions_pedido_id is null or _os.champions_item_id is null))
         or (c.codigo = 'produto' and coalesce(trim(_os.product_name), '') = '')
         or (c.codigo = 'quantidade' and (_os.quantity is null or _os.quantity <= 0))
         or (c.codigo = 'prazo_entrega' and _os.delivery_date is null)
         or (c.codigo = 'os_number' and coalesce(trim(_os.os_number), '') = '')
         or (c.codigo = 'tecnica' and coalesce(trim(_os.technique), '') = '')
    ) as f;
$function$;

comment on function public.integration_os_externa_faltas(public.service_orders) is
  'Codigos do que falta para a O.S. EXTERNA ir ao Supply. Vazio = pode enviar. Espelhado em src/features/service-orders/lib/envio-supply.ts.';

revoke execute on function public.integration_os_externa_faltas(public.service_orders)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Envelope os.fechada@1 com as caracteristicas do produto.
-- ---------------------------------------------------------------------------
create or replace function public.integration_os_externa_payload(_os public.service_orders)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select jsonb_build_object(
    'evento_id', gen_random_uuid(),
    'tipo', 'os.fechada',
    'versao', 1,
    'origem', 'Promo_Design_V2',
    'ocorrido_em', to_char(coalesce(_os.updated_at, now()) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'correlacao_id', _os.os_number,
    'ids', jsonb_build_object(
      'design_os_id', _os.id::text,
      'champions_pedido_id', _os.champions_pedido_id::text,
      'champions_item_id', _os.champions_item_id::text
    ),
    'dados', c.base || jsonb_build_object(
      -- contrato os.fechada@1 (obrigatorios)
      'arte_url', coalesce(nullif(_os.art_file, ''), nullif(_os.art_file_data_url, ''), 'acervo:' || _os.art_asset_id::text),
      'mockup_url', _os.mockup_image_url,
      'cores', public.integration_os_cores(_os.art_colors),
      'pedido_numero', _os.os_number,
      'aprovado_em', to_char(coalesce(_os.updated_at, now()) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'execucao', 'externa',
      -- R-17 do Supply: os / design_os_id / pedido_numero montam a tarefa
      'os', _os.os_number,
      'design_os_id', _os.id::text,
      -- caracteristicas do produto e da personalizacao
      'produto_nome', _os.product_name,
      'tecnica', _os.technique,
      'area', jsonb_strip_nulls(jsonb_build_object(
        'nome', nullif(_os.area_name, ''),
        'largura_cm', nullif(_os.area_width, ''),
        'altura_cm', nullif(_os.area_height, ''),
        'forma', nullif(_os.area_shape, '')
      )),
      'prazo_entrega', _os.delivery_date,
      'solicitante_email', (select u.email from auth.users u where u.id = _os.user_id),
      'source', 'promo_design'
    )
  )
  from (
    select jsonb_strip_nulls(jsonb_build_object(
      'produto_sku', nullif(_os.product_sku, ''),
      'produto_material', nullif(_os.product_material, ''),
      'cores_produto', nullif(_os.product_colors, ''),
      'gravacao_detalhe', nullif(_os.gravacao_detalhe, ''),
      'art_dpi', nullif(_os.art_dpi, ''),
      'observacoes', nullif(_os.observations, ''),
      'cliente_nome', nullif(_os.client_name, ''),
      'cliente_empresa', nullif(_os.client_company, ''),
      'cliente_email', nullif(_os.client_email, ''),
      'cliente_telefone', nullif(_os.client_phone, ''),
      'qtd_pedida', _os.quantity,
      'qtd_liberada', nullif(trim(coalesce(_os.qtd_liberada, '')), ''),
      'qtd_compra', nullif(trim(coalesce(_os.qtd_compra, '')), ''),
      'grupo_material', case
                          when lower(coalesce(_os.product_material, '')) like '%vidro%'
                            or lower(coalesce(_os.product_material, '')) like '%porcelana%' then 'vidro'
                          else 'outro'
                        end,
      'grupo_producao', case
                          when lower(coalesce(_os.gravacao_detalhe, '')) like '%peça lisa%'
                            or lower(coalesce(_os.gravacao_detalhe, '')) like '%peca lisa%'
                          then 'gravacao_externa'
                          else 'fabricado_personalizado'
                        end,
      'faz_parte_kit', coalesce(_os.faz_parte_kit, false),
      'material_evento', coalesce(_os.material_evento, false),
      'aprovar_primeira_peca', coalesce(_os.aprovar_primeira_peca, false),
      'identificacao_caixa', nullif(_os.identificacao_caixa, '')
    )) as base
  ) as c;
$function$;

comment on function public.integration_os_externa_payload(public.service_orders) is
  'Envelope os.fechada@1 (kit promo-tarefas) da O.S. externa para o tarefas-inbox do Supply. Leva a quantidade pedida sem acrescimo; o Supply aplica 2% (3% vidro/porcelana) pelo grupo_material.';
revoke execute on function public.integration_os_externa_payload(public.service_orders)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. O gatilho sabe a execucao. `service_orders.execucao` e texto livre
--    (NULL/''/interna/externa). A comparacao vive aqui para o gatilho e a
--    API lerem a mesma regra.
-- ---------------------------------------------------------------------------
-- (funcao de comparacao: coalesce(execucao,'interna') = 'externa')
create or replace function public.integration_os_e_externa(_os public.service_orders)
returns boolean
language sql
immutable
set search_path = ''
as $function$
  select coalesce(_os.execucao, 'interna') = 'externa';
$function$;

revoke execute on function public.integration_os_e_externa(public.service_orders) from public, anon, authenticated;
grant execute on function public.integration_os_e_externa(public.service_orders) to service_role;

create or replace function public.tg_os_integration_enqueue()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_externa boolean := coalesce(new.execucao, 'interna') = 'externa';
  v_payload jsonb;
  v_faltas  text[];
begin
  if new.status is not distinct from old.status then
    -- A O.S. externa continua em `pronta`: o que faltava para o Supply pode
    -- ter chegado num UPDATE que nao muda o status.
    if new.status = 'pronta'
       and v_externa
       and not coalesce(new.deleted_at is not null, false)
       and not coalesce(new.eh_teste, false)
       and public.integration_os_externa_faltas(new) = '{}'::text[]
       and exists (
         select 1 from public.integration_queue q
          where q.entity = 'service_order' and q.entity_id = new.id
            and q.event = 'os.closed' and q.destination = 'supply'
            and q.status = 'skipped'
       ) then
      perform public.integration_enqueue('service_order', new.id, 'os.closed', 'supply',
                                         public.integration_os_externa_payload(new));
    end if;
    return new;
  end if;

  if new.status = 'pronta' then
    if v_externa then
      -- SO o Supply. Nada de fast_gravacoes: a peca e fabricada/gravadora.
      if coalesce(new.deleted_at is not null, false) or coalesce(new.eh_teste, false) then
        return new;
      end if;
      v_faltas := public.integration_os_externa_faltas(new);
      if v_faltas = '{}'::text[] then
        v_payload := public.integration_os_externa_payload(new);
        perform public.integration_enqueue('service_order', new.id, 'os.closed', 'supply', v_payload);
      else
        -- Nao enfileira: a linha diz o que falta (visivel no painel da OS).
        -- Nao toca envio entregue: se ja foi ao Supply, a falta e de edicao.
        if not exists (
          select 1 from public.integration_queue q
           where q.entity = 'service_order' and q.entity_id = new.id
             and q.event = 'os.closed' and q.destination = 'supply'
             and q.status = 'delivered'
        ) then
          insert into public.integration_queue (entity, entity_id, event, destination, payload, status, last_error)
          values ('service_order', new.id, 'os.closed', 'supply', '{}'::jsonb, 'skipped',
                  'falta para o Supply: ' || array_to_string(v_faltas, ', '))
          on conflict (entity, entity_id, event, destination) do update
            set payload = '{}'::jsonb,
                status = 'skipped',
                last_error = excluded.last_error,
                delivered_at = null
            where public.integration_queue.status <> 'delivered';
        end if;
      end if;
    else
      v_payload := public.integration_os_payload(new);
      perform public.integration_enqueue('service_order', new.id, 'os.closed', 'fast_gravacoes', v_payload);
    end if;
  elsif new.status = 'entregue' then
    if not v_externa then
      v_payload := public.integration_os_payload(new);
      perform public.integration_enqueue('service_order', new.id, 'os.completed', 'fast_gravacoes', v_payload);
    end if;
  end if;

  return new;
end;
$function$;

-- O gatilho de 20261203160000 (trg_os_integration_enqueue) aponta para esta
-- funcao pelo nome; nada mais a criar. Garantia de que existe mesmo:
do $$
begin
  if not exists (
    select 1 from pg_trigger t
     where t.tgrelid = 'public.service_orders'::regclass
       and t.tgname = 'trg_os_integration_enqueue'
       and not t.tgisinternal
  ) then
    execute 'create trigger trg_os_integration_enqueue after update of status on public.service_orders
               for each row execute function public.tg_os_integration_enqueue()';
  end if;
end $$;

-- Reaplicacao: so as linhas antigas (receive-os-sync, sem `tipo`) do destino
-- supply seguem ignoradas. As novas (envelope com `tipo`) ficam intactas.
update public.integration_queue
   set status = 'skipped',
       last_error = coalesce(last_error, 'destino supply antigo: OS externa usa o tarefas-inbox')
 where destination = 'supply'
   and status = 'pending'
   and not (payload ? 'tipo');

-- ---------------------------------------------------------------------------
-- 4. O que falta chegar tambem reavalia O.S. externa `pronta`.
--    (UPDATE que nao muda `status`: status nao e listado entre as colunas.)
-- ---------------------------------------------------------------------------
create or replace function public.tg_os_integration_reevalua_externa()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_os public.service_orders;
  v_faltas text[];
begin
  if new.status <> 'pronta'
     or coalesce(new.execucao, 'interna') <> 'externa'
     or coalesce(new.deleted_at is not null, false)
     or coalesce(new.eh_teste, false) then
    return new;
  end if;
  if (to_jsonb(new) - 'updated_at' - 'lock_version') = (to_jsonb(old) - 'updated_at' - 'lock_version') then
    return new; -- nada do que o Supply usa mudou
  end if;
  v_faltas := public.integration_os_externa_faltas(new);
  if v_faltas = '{}'::text[] then
    if exists (
      select 1 from public.integration_queue q
       where q.entity = 'service_order' and q.entity_id = new.id
         and q.event = 'os.closed' and q.destination = 'supply'
         and q.status = 'skipped'
    ) then
      perform public.integration_enqueue('service_order', new.id, 'os.closed', 'supply',
                                         public.integration_os_externa_payload(new));
    elsif not exists (
      select 1 from public.integration_queue q
       where q.entity = 'service_order' and q.entity_id = new.id
         and q.event = 'os.closed' and q.destination = 'supply'
    ) then
      -- Ficou `pronta` externa por outro caminho (import/restauracao): envia.
      perform public.integration_enqueue('service_order', new.id, 'os.closed', 'supply',
                                         public.integration_os_externa_payload(new));
    end if;
  elsif exists (
    select 1 from public.integration_queue q
     where q.entity = 'service_order' and q.entity_id = new.id
       and q.event = 'os.closed' and q.destination = 'supply'
       and q.status = 'skipped'
  ) then
    update public.integration_queue
       set last_error = 'falta para o Supply: ' || array_to_string(v_faltas, ', ')
     where entity = 'service_order' and entity_id = new.id
       and event = 'os.closed' and destination = 'supply' and status = 'skipped';
  end if;
  return new;
end;
$function$;

drop trigger if exists tg_os_integration_reevalua_externa on public.service_orders;
create trigger tg_os_integration_reevalua_externa
  after update of art_file, art_file_data_url, art_asset_id, mockup_image_url, art_colors,
                  champions_pedido_id, champions_item_id, delivery_date, quantity, product_name,
                  product_sku, product_material, product_colors, technique, gravacao_detalhe,
                  area_name, area_width, area_height, area_shape, art_dpi, observations,
                  client_name, client_company, client_email, client_phone, identificacao_caixa,
                  faz_parte_kit, material_evento, aprovar_primeira_peca, qtd_compra, qtd_liberada,
                  execucao, deleted_at
  on public.service_orders
  for each row
  execute function public.tg_os_integration_reevalua_externa();
revoke execute on function public.tg_os_integration_enqueue() from public, anon, authenticated;
grant execute on function public.tg_os_integration_enqueue() to service_role;
revoke execute on function public.tg_os_integration_reevalua_externa() from public, anon, authenticated;
grant execute on function public.tg_os_integration_reevalua_externa() to service_role;

-- ---------------------------------------------------------------------------
-- 5. A fila e `integration_queue` (a mesma do adapter supply); a leitura ja e
--    liberada ao dono/membro da org pela policy "Org members can view
--    integration queue" (20261127010000). Reafirmada aqui so para a PR provar
--    que a tela le com RLS e nao com service_role.
-- ---------------------------------------------------------------------------
drop policy if exists "Org members can view integration queue" on public.integration_queue;
grant select on public.integration_queue to authenticated;
create policy "Org members can view integration queue"
  on public.integration_queue
  for select
  to authenticated
  using (
    (
      entity = 'service_order'
      and exists (
        select 1
          from public.service_orders so
         where so.id = integration_queue.entity_id
           and (
             so.user_id = auth.uid()
             or (
               so.organization_id is not null
               and public.is_member_of(auth.uid(), so.organization_id)
             )
           )
      )
    )
    or (
      entity = 'design'
      and exists (
        select 1
          from public.mockup_drafts d
         where d.id = integration_queue.entity_id
           and d.user_id = auth.uid()
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 6. Situacao do envio ao Supply para o painel da O.S.
--    (uma RPC so: fila + faltas atuais, sem expor payload ao cliente)
--    SECURITY DEFINER: le integration_queue por dentro; recusa quem nao e
--    dono nem membro da organisacao da O.S.
-- ---------------------------------------------------------------------------
create or replace function public.integration_os_supply_envio(_os_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_os public.service_orders;
  v_ok boolean;
  v_q  public.integration_queue;
begin
  if auth.uid() is null then
    raise exception 'ERR_NOT_AUTHENTICATED' using errcode = '42501';
  end if;

  select * into v_os from public.service_orders where id = _os_id;
  if not found then
    raise exception 'ERR_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_ok := v_os.user_id = auth.uid()
          or (v_os.organization_id is not null and public.is_member_of(auth.uid(), v_os.organization_id));
  if not v_ok then
    raise exception 'ERR_NOT_MEMBER' using errcode = '42501';
  end if;

  select * into v_q
    from public.integration_queue q
   where q.entity = 'service_order' and q.entity_id = _os_id
     and q.event = 'os.closed' and q.destination = 'supply';

  return jsonb_build_object(
    'os_id', _os_id,
    'externa', coalesce(v_os.execucao, 'interna') = 'externa',
    'faltas', public.integration_os_externa_faltas(v_os),
    'event_id', v_q.event_id,
    'status', v_q.status,
    'attempts', coalesce(v_q.attempts, 0),
    'last_error', v_q.last_error,
    'delivered_at', v_q.delivered_at,
    'next_attempt_at', v_q.next_attempt_at,
    'created_at', v_q.created_at
  );
end;
$function$;

comment on function public.integration_os_supply_envio(uuid) is
  'Situacao do envio da O.S. ao Supply (tarefas-inbox): status da fila, tentativas, ultimo erro e faltas atuais. Só dono/membro da org.';

revoke execute on function public.integration_os_supply_envio(uuid) from public, anon;
grant execute on function public.integration_os_supply_envio(uuid) to authenticated, service_role;