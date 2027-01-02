-- ============================================================================
-- E343: a O.S. de execucao EXTERNA vai ao Supply com todas as caracteristicas
-- do produto (envelope os.fechada@1 do kit promo-tarefas -> eventos-inbox).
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
--      { evento_id, tipo: 'os.fechada', versao: 1, origem: 'design',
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
--      last_error = 'falta para o Supply: <codigos>' e o painel mostra o que
--      falta. Enquanto nao foi entregue, qualquer UPDATE no que vai no evento
--      reavalia a linha (manda os dados atuais, ou volta a `skipped`).
--      O.S. que passa a externa tira do Fast o aviso ainda nao entregue.
--      O que deixa de valer nao sai: O.S. que volta a interna, e excluida,
--      marcada de teste ou cancelada tira da fila o envio ao Supply ainda nao
--      entregue; a que volta a interna ja `pronta` passa a ir ao Fast. Reenvio
--      manual ou falha atrasada nao devolve a linha para a fila.
--      O que ja foi entregue nao e desfeito por aqui.
--   O "arquivo final" e uma referencia (caminho no Storage, acervo ou URL):
--   so o nome do arquivo, ou o arquivo em base64, nao serve (contrato
--   os.fechada@1: nunca o arquivo dentro do evento).
--   5. `integration_os_supply_envio(_os_id)` devolve a situacao do envio ao
--      painel (security definer; so dono ou membro da organizacao da O.S.).
--
-- NAO MUDA
--   - O evento leva a quantidade pedida, sem acrescimo, mais grupo_material e
--     grupo_producao. A conta de compra (2%, 3% vidro/porcelana, para cima;
--     peca lisa usa a liberada) fica num lugar so: o adapter do Supply.
--   - O evento do barramento (os.fechada em `aprovada`) e outro caminho.
--   - O payload das O.S. internas continua `integration_os_payload`.
--
-- IMPACTO EM PRODUCAO
--   Aplicada ao juntar. Idempotente (create or replace, drop trigger if
--   exists). Nao altera linha existente, tabela nem policy.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. Referencia do arquivo final que o Supply consegue localizar. NULL quando
--    so ha o nome do arquivo ou o arquivo em base64.
-- ---------------------------------------------------------------------------
create or replace function public.integration_os_arte_ref(_os public.service_orders)
returns text
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce(
    case
      when coalesce(_os.art_file_data_url, '') = '' or _os.art_file_data_url like 'data:%' then null
      when _os.art_file_data_url ~* '^https?://' then _os.art_file_data_url
      else 'art-uploads/' || _os.art_file_data_url
    end,
    (select 'assets/' || a.file_path from public.assets a where a.id = _os.art_asset_id),
    case when _os.art_file ~* '^https?://' then _os.art_file end
  );
$function$;

revoke execute on function public.integration_os_arte_ref(public.service_orders)
  from public, anon, authenticated;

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
      select c.ord as ordem, c.codigo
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
         (c.codigo = 'arquivo_final' and public.integration_os_arte_ref(_os) is null)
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
volatile
security definer
set search_path = ''
as $function$
  select jsonb_build_object(
    'evento_id', gen_random_uuid(),
    'tipo', 'os.fechada',
    'versao', 1,
    'origem', 'design',
    'ocorrido_em', to_char(coalesce(_os.updated_at, now()) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'correlacao_id', _os.os_number,
    'ids', jsonb_build_object(
      'design_os_id', _os.id::text,
      'champions_pedido_id', _os.champions_pedido_id::text,
      'champions_item_id', _os.champions_item_id::text
    ),
    'dados', c.base || jsonb_build_object(
      -- contrato os.fechada@1 (obrigatorios)
      'arte_url', public.integration_os_arte_ref(_os),
      'arte_nome', nullif(_os.art_file, ''),
      'mockup_url', _os.mockup_image_url,
      'cores', public.integration_os_cores(_os.art_colors),
      -- sem `pedido_numero`: o Design nao tem o numero do pedido, e o Supply o
      -- usaria no titulo no lugar do numero da O.S.
      'aprovado_em', to_char(coalesce(_os.updated_at, now()) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'execucao', 'externa',
      -- R-17 do Supply: os / design_os_id montam a tarefa
      'os', _os.os_number,
      'design_os_id', _os.id::text,
      -- caracteristicas do produto e da personalizacao
      'produto_nome', _os.product_name,
      'tecnica', _os.technique,
      'area', jsonb_strip_nulls(jsonb_build_object(
        'nome', nullif(_os.area_name, ''),
        'largura_cm', _os.area_width,
        'altura_cm', _os.area_height,
        'forma', nullif(_os.area_shape, '')
      )),
      'prazo_entrega', _os.delivery_date,
      'solicitante_email', (select u.email from auth.users u where u.id = _os.user_id),
      -- Condicoes padrao de toda O.S. a fabricante/gravadora (DOMINIO C2-22).
      -- O texto da clausula e do Supply; a consequencia de defeito ainda nao
      -- tem texto aprovado e por isso nao vai.
      'condicoes', jsonb_build_object(
        'proibido_marca_do_fornecedor', true,
        'proibido_divulgar_projeto_ou_marca_do_cliente', true
      ),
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
      'qtd_pedida', _os.quantity,
      'qtd_liberada', nullif(trim(coalesce(_os.qtd_liberada, '')), ''),
      'qtd_compra', nullif(trim(coalesce(_os.qtd_compra, '')), ''),
      'grupo_material', case
                          when lower(coalesce(_os.product_material, '')) like '%vidro%'
                            or lower(coalesce(_os.product_material, '')) like '%porcelana%' then 'vidro'
                          else 'outro'
                        end,
      -- Qtd. liberada pela triagem so existe na peca lisa.
      'grupo_producao', case
                          when trim(coalesce(_os.qtd_liberada, '')) ~ '^[1-9]'
                            or lower(coalesce(_os.gravacao_detalhe, '')) like '%peça lisa%'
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
  'Envelope os.fechada@1 da O.S. externa para a eventos-inbox do Supply. Leva a quantidade pedida; a de compra e calculada no adapter.';
revoke execute on function public.integration_os_externa_payload(public.service_orders)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. O gatilho sabe a execucao. `service_orders.execucao` e texto livre; NULL
--    ou vazio segue como interna.
-- ---------------------------------------------------------------------------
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
    return new; -- mudanca sem trocar a situacao: tg_os_integration_reevalua_externa
  end if;

  if new.status = 'cancelada' then
    update public.integration_queue
       set status = 'skipped', last_error = 'O.S. cancelada'
     where entity = 'service_order' and entity_id = new.id
       and event = 'os.closed' and destination = 'supply'
       and status in ('pending', 'failed', 'dead');
  elsif new.status = 'pronta' then
    if v_externa then
      -- SO o Supply. Nada de fast_gravacoes: a peca e fabricada/gravadora.
      if coalesce(new.deleted_at is not null, false) or coalesce(new.eh_teste, false) then
        return new;
      end if;
      update public.integration_queue
         set status = 'skipped', last_error = 'O.S. passou a execucao externa'
       where entity = 'service_order' and entity_id = new.id
         and event = 'os.closed' and destination = 'fast_gravacoes'
         and status in ('pending', 'failed', 'dead');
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
      update public.integration_queue
         set status = 'skipped', last_error = 'O.S. passou a execucao interna'
       where entity = 'service_order' and entity_id = new.id
         and event = 'os.closed' and destination = 'supply'
         and status in ('pending', 'failed', 'dead');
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
  v_faltas text[];
  v_status text;
begin
  if (to_jsonb(new) - 'updated_at' - 'lock_version') = (to_jsonb(old) - 'updated_at' - 'lock_version') then
    return new; -- nada do que o Supply usa mudou
  end if;

  if coalesce(new.execucao, 'interna') <> 'externa'
     or new.deleted_at is not null
     or coalesce(new.eh_teste, false) then
    -- Deixou de valer para o Supply: o que ainda nao saiu nao sai mais.
    update public.integration_queue
       set status = 'skipped', last_error = 'O.S. deixou de ser externa ou foi excluida'
     where entity = 'service_order' and entity_id = new.id
       and event = 'os.closed' and destination = 'supply'
       and status in ('pending', 'failed', 'dead');
    -- Voltou a interna ja pronta: o Fast precisa do aviso que nao recebeu.
    if old.status = 'pronta' and new.status = 'pronta'
       and coalesce(old.execucao, 'interna') = 'externa'
       and coalesce(new.execucao, 'interna') <> 'externa'
       and new.deleted_at is null
       and not coalesce(new.eh_teste, false)
       and not exists (
         select 1 from public.integration_queue q
          where q.entity = 'service_order' and q.entity_id = new.id
            and q.event = 'os.closed' and q.destination = 'fast_gravacoes'
            and q.status = 'delivered'
       ) then
      perform public.integration_enqueue('service_order', new.id, 'os.closed', 'fast_gravacoes',
                                         public.integration_os_payload(new));
    end if;
    return new;
  end if;

  if new.status <> 'pronta' then
    return new;
  end if;

  -- Fast so recebe O.S. interna: o que ainda nao saiu para ele nao sai mais.
  update public.integration_queue
     set status = 'skipped', last_error = 'O.S. passou a execucao externa'
   where entity = 'service_order' and entity_id = new.id
     and event = 'os.closed' and destination = 'fast_gravacoes'
     and status in ('pending', 'failed', 'dead');

  select q.status into v_status from public.integration_queue q
   where q.entity = 'service_order' and q.entity_id = new.id
     and q.event = 'os.closed' and q.destination = 'supply';
  if v_status = 'delivered' then
    return new;
  end if;

  v_faltas := public.integration_os_externa_faltas(new);
  if v_faltas = '{}'::text[] then
    perform public.integration_enqueue('service_order', new.id, 'os.closed', 'supply',
                                       public.integration_os_externa_payload(new));
  elsif v_status is not null then
    update public.integration_queue
       set status = 'skipped', payload = '{}'::jsonb,
           last_error = 'falta para o Supply: ' || array_to_string(v_faltas, ', ')
     where entity = 'service_order' and entity_id = new.id
       and event = 'os.closed' and destination = 'supply';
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
                  client_name, client_company, identificacao_caixa, os_number,
                  faz_parte_kit, material_evento, aprovar_primeira_peca, qtd_compra, qtd_liberada,
                  execucao, deleted_at, eh_teste
  on public.service_orders
  for each row
  execute function public.tg_os_integration_reevalua_externa();
revoke execute on function public.tg_os_integration_enqueue() from public, anon, authenticated;
grant execute on function public.tg_os_integration_enqueue() to service_role;
revoke execute on function public.tg_os_integration_reevalua_externa() from public, anon, authenticated;
grant execute on function public.tg_os_integration_reevalua_externa() to service_role;

-- ---------------------------------------------------------------------------
-- 5. Guarda na propria fila: linha do Supply de O.S. que nao vale mais nao
--    volta a `pending`, venha do reenvio manual ou de falha atrasada do
--    despachante. So em escrita de `status` (a reserva do despachante nao).
-- ---------------------------------------------------------------------------
create or replace function public.integration_os_supply_apta(_os public.service_orders)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select _os.status in ('pronta', 'entregue', 'concluida')
     and coalesce(_os.execucao, 'interna') = 'externa'
     and _os.deleted_at is null
     and not coalesce(_os.eh_teste, false);
$function$;

revoke execute on function public.integration_os_supply_apta(public.service_orders)
  from public, anon, authenticated;

create or replace function public.tg_integration_queue_supply_apta()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not exists (
    select 1 from public.service_orders s
     where s.id = new.entity_id and public.integration_os_supply_apta(s)
  ) then
    new.status := 'skipped';
    new.last_error := 'O.S. nao vale mais para o Supply (interna, cancelada, excluida ou reaberta)';
  end if;
  return new;
end;
$function$;

revoke execute on function public.tg_integration_queue_supply_apta() from public, anon, authenticated;

drop trigger if exists trg_integration_queue_supply_apta on public.integration_queue;
create trigger trg_integration_queue_supply_apta
  before update of status on public.integration_queue
  for each row
  when (new.destination = 'supply' and new.entity = 'service_order' and new.event = 'os.closed'
        and new.status in ('pending', 'failed', 'dead'))
  execute function public.tg_integration_queue_supply_apta();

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
    'apta', public.integration_os_supply_apta(v_os),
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
  'Situacao do envio da O.S. ao Supply (eventos-inbox): status da fila, tentativas, ultimo erro e faltas atuais. Só dono/membro da org.';

revoke execute on function public.integration_os_supply_envio(uuid) from public, anon;
grant execute on function public.integration_os_supply_envio(uuid) to authenticated, service_role;