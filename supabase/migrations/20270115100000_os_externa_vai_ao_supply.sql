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
--   3. `tg_os_integration_enqueue()` e a UNICA funcao que acerta as duas filas,
--      em qualquer UPDATE ou DELETE da O.S.:
--      - externa apta vai SO ao Supply; interna/nao informada SO ao Fast;
--      - linha viva (pendente, em envio, falhada, esgotada) so existe com a
--        O.S. apta agora, com o conteudo atual; reaberta, cancelada, excluida,
--        de teste ou trocada de execucao sai da fila (Supply e Fast);
--      - a linha nasce ou renasce so em `pronta` (os.closed) ou `entregue`
--        (os.completed); repetir nao duplica (3 itens externos = 3 eventos).
--   4. A O.S. externa `pronta` que ainda nao tem o que o Supply exige nao e
--      enfileirada: a fila guarda a linha `skipped` com
--      last_error = 'falta para o Supply: <codigos>' e o painel mostra o que
--      falta; completou, segue sozinha.
--   5. Linha entregue nunca e alterada. O.S. que mudou depois do envio ganha a
--      linha `os.revisar` (skipped) no mesmo destino, para uma pessoa decidir;
--      se mudou de porta, a linha da outra porta fica `skipped` ate alguem
--      reenviar. Nada sai duas vezes sozinho.
--   6. A coluna `integration_queue.payload_em_envio` guarda o que saiu na
--      reserva do despachante; gatilhos na fila conferem o que ele e o reenvio
--      manual escrevem (falha atrasada nao devolve O.S. que nao vale mais).
--   O "arquivo final" e uma referencia (caminho no Storage, acervo ou URL):
--   so o nome do arquivo, ou o arquivo em base64, nao serve (contrato
--   os.fechada@1: nunca o arquivo dentro do evento).
--   7. `integration_os_supply_envio(_os_id)` devolve a situacao do envio ao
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
--   exists, add column if not exists). Acrescenta uma coluna anulavel a
--   integration_queue; nao altera linha existente nem policy. Passa a valer
--   tambem para o Fast: O.S. de teste, excluida, cancelada ou reaberta nao fica
--   na fila.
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
-- 3. As regras, uma vez so: quem pode receber o que, e o que e "mudou".
-- ---------------------------------------------------------------------------
create or replace function public.integration_os_apta(
  _os public.service_orders, _destination text, _event text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce(
    _os.deleted_at is null
    and not coalesce(_os.eh_teste, false)
    and case
          when _destination = 'supply' and _event = 'os.closed' then
            _os.status in ('pronta', 'entregue', 'concluida')
            and coalesce(_os.execucao, 'interna') = 'externa'
          when _destination = 'fast_gravacoes' and _event = 'os.closed' then
            _os.status in ('pronta', 'entregue', 'concluida')
            and coalesce(_os.execucao, 'interna') <> 'externa'
          when _destination = 'fast_gravacoes' and _event = 'os.completed' then
            _os.status in ('entregue', 'concluida')
            and coalesce(_os.execucao, 'interna') <> 'externa'
          else false
        end,
    false);
$function$;

create or replace function public.integration_os_motivo(
  _os public.service_orders, _destination text, _event text
)
returns text
language sql
stable
security definer
set search_path = ''
as $function$
  select case
    when _os.id is null or _os.deleted_at is not null then 'O.S. excluida'
    when coalesce(_os.eh_teste, false) then 'O.S. marcada de teste'
    when _os.status = 'cancelada' then 'O.S. cancelada'
    when _os.status not in ('pronta', 'entregue', 'concluida')
      or (_event = 'os.completed' and _os.status = 'pronta') then 'O.S. reaberta'
    when _destination = 'fast_gravacoes' and _os.execucao = 'externa'
      then 'O.S. passou a execucao externa'
    when _destination = 'supply' and coalesce(_os.execucao, 'interna') <> 'externa'
      then 'O.S. passou a execucao interna'
    else 'O.S. mudou'
  end;
$function$;

create or replace function public.integration_os_evento_payload(
  _os public.service_orders, _destination text
)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $function$
  select case when _destination = 'supply' then public.integration_os_externa_payload(_os)
              else public.integration_os_payload(_os) end;
$function$;

-- O que o destino recebe, sem o que muda sozinho (id do envelope e datas) nem
-- a situacao da O.S. (pronta -> entregue nao e mudanca do pedido).
create or replace function public.integration_os_conteudo(_payload jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $function$
  select (_payload - 'evento_id' - 'ocorrido_em' - 'status' - 'updated_at') #- '{dados,aprovado_em}';
$function$;

-- Compara so as chaves que foram enviadas: linha antiga com menos campos nao
-- vira "mudou".
create or replace function public.integration_os_divergiu(_enviado jsonb, _atual jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $function$
  select exists (
    select 1 from jsonb_each(public.integration_os_conteudo(_enviado)) k
     where k.value is distinct from public.integration_os_conteudo(_atual) -> k.key
  );
$function$;

-- Ja foi entregue a este destino? (Supply antigo, sem `tipo`, nao conta.)
create or replace function public.integration_os_entregue_a(_os_id uuid, _destination text)
returns boolean
language sql
volatile
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.integration_queue q
     where q.entity = 'service_order' and q.entity_id = _os_id
       and q.destination = _destination and q.event in ('os.closed', 'os.completed')
       and q.status = 'delivered'
       and (_destination <> 'supply' or q.payload ? 'tipo')
  );
$function$;

-- Ja enviada e mudou: fica registrado para uma pessoa decidir. Nunca sai sozinho.
create or replace function public.integration_os_registrar_revisao(
  _os_id uuid, _destination text, _motivo text, _payload jsonb
)
returns void
language sql
volatile
security definer
set search_path = ''
as $function$
  insert into public.integration_queue
    (entity, entity_id, event, destination, payload, status, last_error)
  values
    ('service_order', _os_id, 'os.revisar', _destination, _payload, 'skipped',
     'mudou depois do envio, decidir: ' || _motivo)
  on conflict (entity, entity_id, event, destination) do update
    set payload = excluded.payload,
        last_error = excluded.last_error,
        created_at = now();
$function$;

revoke execute on function public.integration_os_apta(public.service_orders, text, text)
  from public, anon, authenticated;
revoke execute on function public.integration_os_motivo(public.service_orders, text, text)
  from public, anon, authenticated;
revoke execute on function public.integration_os_evento_payload(public.service_orders, text)
  from public, anon, authenticated;
revoke execute on function public.integration_os_conteudo(jsonb) from public, anon, authenticated;
revoke execute on function public.integration_os_divergiu(jsonb, jsonb)
  from public, anon, authenticated;
revoke execute on function public.integration_os_entregue_a(uuid, text)
  from public, anon, authenticated;
revoke execute on function public.integration_os_registrar_revisao(uuid, text, text, jsonb)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. UMA funcao recebe a O.S. e acerta as duas filas, em qualquer UPDATE ou
--    DELETE. A linha nasce (ou renasce) so quando a O.S. esta em `pronta`
--    (os.closed) ou `entregue` (os.completed); linha viva acompanha a O.S.
-- ---------------------------------------------------------------------------
create or replace function public.tg_os_integration_enqueue()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  f         record;
  q         public.integration_queue;
  v_viva    boolean;
  v_apta    boolean;
  v_antes   boolean;
  v_mudou   boolean;
  v_retida  boolean;
  v_payload jsonb;
  v_faltas  text[];
begin
  if tg_op = 'DELETE' then
    update public.integration_queue
       set status = 'skipped', last_error = 'O.S. excluida'
     where entity = 'service_order' and entity_id = old.id
       and event in ('os.closed', 'os.completed')
       and status in ('pending', 'failed', 'dead');
    perform public.integration_os_registrar_revisao(old.id, x.destination, 'O.S. excluida', x.payload)
       from public.integration_queue x
      where x.entity = 'service_order' and x.entity_id = old.id and x.status = 'delivered'
        and x.event in ('os.closed', 'os.completed')
        and (x.destination <> 'supply' or x.payload ? 'tipo')
        and public.integration_os_apta(old, x.destination, x.event);
    return old;
  end if;

  -- Trava as linhas ANTES de decidir: o despachante que esta marcando o
  -- resultado termina primeiro, ou espera esta transacao.
  perform 1 from public.integration_queue
    where entity = 'service_order' and entity_id = new.id
    order by destination, event
    for update;

  for f in
    select * from (values
      ('supply', 'os.closed', 'pronta'),
      ('fast_gravacoes', 'os.closed', 'pronta'),
      ('fast_gravacoes', 'os.completed', 'entregue')
    ) as t(destino, evento, nasce)
  loop
    select * into q from public.integration_queue x
     where x.entity = 'service_order' and x.entity_id = new.id
       and x.event = f.evento and x.destination = f.destino;
    v_viva := coalesce(q.status in ('pending', 'failed', 'dead'), false);
    v_apta := public.integration_os_apta(new, f.destino, f.evento);
    v_antes := public.integration_os_apta(old, f.destino, f.evento);

    if q.status = 'delivered' then
      -- Linha entregue nunca muda.
      if (f.destino <> 'supply' or q.payload ? 'tipo')
         and (v_apta <> v_antes
              or public.integration_os_conteudo(public.integration_os_evento_payload(old, f.destino))
                 is distinct from
                 public.integration_os_conteudo(public.integration_os_evento_payload(new, f.destino)))
      then
        v_payload := public.integration_os_evento_payload(new, f.destino);
        if not v_apta or public.integration_os_divergiu(q.payload, v_payload) then
          perform public.integration_os_registrar_revisao(
            new.id, f.destino, public.integration_os_motivo(new, f.destino, f.evento), v_payload);
        end if;
      end if;
      continue;
    end if;

    if not v_apta then
      if v_viva then
        update public.integration_queue
           set status = 'skipped',
               last_error = public.integration_os_motivo(new, f.destino, f.evento)
         where event_id = q.event_id and status <> 'delivered';
      end if;
      continue;
    end if;

    v_payload := public.integration_os_evento_payload(new, f.destino);
    v_mudou := old.status is distinct from new.status
      or not v_antes
      or public.integration_os_conteudo(public.integration_os_evento_payload(old, f.destino))
         is distinct from public.integration_os_conteudo(v_payload);

    if not v_viva then
      if new.status <> f.nasce or not v_mudou then
        continue;
      end if;
      -- Sem linha, edicao so cria quando a O.S. passou a estar apta agora, e so
      -- o os.closed: nada de reenviar O.S. antiga nem concluir sem ter fechado.
      if q.event_id is null and old.status = new.status
         and (v_antes or f.evento = 'os.completed') then
        continue;
      end if;
    end if;

    v_faltas := '{}'::text[];
    if f.destino = 'supply' then
      v_faltas := public.integration_os_externa_faltas(new);
    end if;
    if v_faltas <> '{}'::text[] then
      -- Nao enfileira: a linha diz o que falta (visivel no painel da OS).
      insert into public.integration_queue
        (entity, entity_id, event, destination, payload, status, last_error)
      values ('service_order', new.id, f.evento, f.destino, '{}'::jsonb, 'skipped',
              'falta para o Supply: ' || array_to_string(v_faltas, ', '))
      on conflict (entity, entity_id, event, destination) do update
        set payload = '{}'::jsonb, status = 'skipped',
            last_error = excluded.last_error, delivered_at = null
        where public.integration_queue.status <> 'delivered';
      continue;
    end if;

    if v_viva
       and public.integration_os_conteudo(q.payload)
           is not distinct from public.integration_os_conteudo(v_payload) then
      -- Pedido igual: so a situacao e a data do aviso ao Fast acompanham.
      if f.destino <> 'supply' then
        update public.integration_queue set payload = v_payload
         where event_id = q.event_id;
      end if;
      continue;
    end if;

    -- Outra porta ja recebeu esta O.S.: a linha espera uma pessoa reenviar.
    v_retida := not v_viva
      and not public.integration_os_entregue_a(new.id, f.destino)
      and public.integration_os_entregue_a(
            new.id, case f.destino when 'supply' then 'fast_gravacoes' else 'supply' end);

    insert into public.integration_queue
      (entity, entity_id, event, destination, payload, status, last_error)
    values ('service_order', new.id, f.evento, f.destino, v_payload,
            case when v_retida then 'skipped' else 'pending' end,
            case when v_retida then 'ja enviada ao outro destino: decidir antes de reenviar' end)
    on conflict (entity, entity_id, event, destination) do update
      set payload = excluded.payload,
          status = excluded.status,
          last_error = excluded.last_error,
          delivered_at = null,
          -- envio no ar: nao adiantar a proxima tentativa
          attempts = case when public.integration_queue.payload_em_envio is null
                          then 0 else public.integration_queue.attempts end,
          next_attempt_at = case when public.integration_queue.payload_em_envio is null
                                 then now() else public.integration_queue.next_attempt_at end
      where public.integration_queue.status <> 'delivered';
  end loop;

  return new;
end;
$function$;

drop trigger if exists trg_os_integration_enqueue on public.service_orders;
create trigger trg_os_integration_enqueue
  after update or delete on public.service_orders
  for each row
  execute function public.tg_os_integration_enqueue();

revoke execute on function public.tg_os_integration_enqueue() from public, anon, authenticated;
grant execute on function public.tg_os_integration_enqueue() to service_role;

-- ---------------------------------------------------------------------------
-- 5. Guardas na propria fila, para o que o despachante e o reenvio escrevem.
--    `payload_em_envio` guarda o que saiu na reserva: a linha entregue registra
--    o que foi enviado mesmo que a O.S. mude com o envio no ar.
-- ---------------------------------------------------------------------------
alter table public.integration_queue add column if not exists payload_em_envio jsonb;

create or replace function public.tg_integration_queue_os_envio()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.status = 'delivered' then
    return null; -- linha entregue nunca muda (falha atrasada, resposta repetida)
  end if;
  if new.attempts > old.attempts then
    new.payload_em_envio := old.payload;
  end if;
  return new;
end;
$function$;

create or replace function public.tg_integration_queue_os_conferir()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_os     public.service_orders;
  v_atual  jsonb;
  v_faltas text[] := '{}'::text[];
begin
  if new.status = 'delivered' then
    new.payload := coalesce(new.payload_em_envio, new.payload);
    new.payload_em_envio := null;
    return new;
  end if;
  if pg_trigger_depth() > 1 then
    return new; -- escrita dos gatilhos acima: ja decidida
  end if;
  if new.event = 'os.revisar' then
    if new.status <> 'skipped' then
      new.status := 'skipped';
    end if;
    return new;
  end if;

  -- O despachante respondeu sobre um conteudo que ja nao e o atual: o atual
  -- ainda nao foi tentado.
  if new.payload_em_envio is not null
     and public.integration_os_conteudo(new.payload_em_envio)
         is distinct from public.integration_os_conteudo(new.payload) then
    new.status := 'pending';
    new.attempts := 0;
    new.next_attempt_at := now();
  end if;
  new.payload_em_envio := null;
  if new.status = 'skipped' then
    return new;
  end if;
  -- Falha atrasada (escreve o erro) nao solta linha ja retirada ou retida. O
  -- reenvio feito por uma pessoa limpa o erro.
  if tg_op = 'UPDATE' and old.status = 'skipped' and new.last_error is not null then
    new.status := 'skipped';
    new.last_error := old.last_error;
    return new;
  end if;

  select * into v_os from public.service_orders where id = new.entity_id;
  if not public.integration_os_apta(v_os, new.destination, new.event) then
    new.status := 'skipped';
    new.last_error := public.integration_os_motivo(v_os, new.destination, new.event);
    return new;
  end if;
  if new.destination = 'supply' then
    v_faltas := public.integration_os_externa_faltas(v_os);
  end if;
  if v_faltas <> '{}'::text[] then
    new.status := 'skipped';
    new.payload := '{}'::jsonb;
    new.last_error := 'falta para o Supply: ' || array_to_string(v_faltas, ', ');
    return new;
  end if;
  v_atual := public.integration_os_evento_payload(v_os, new.destination);
  if new.destination <> 'supply'
     or public.integration_os_conteudo(new.payload)
        is distinct from public.integration_os_conteudo(v_atual) then
    new.payload := v_atual;
  end if;
  return new;
end;
$function$;

create or replace function public.tg_integration_queue_os_entregue()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_os    public.service_orders;
  v_apta  boolean;
  v_atual jsonb;
begin
  if new.destination = 'supply' and not (new.payload ? 'tipo') then
    return null;
  end if;
  select * into v_os from public.service_orders where id = new.entity_id;
  if not found then
    return null;
  end if;
  v_apta := public.integration_os_apta(v_os, new.destination, new.event);
  v_atual := public.integration_os_evento_payload(v_os, new.destination);
  if not v_apta or public.integration_os_divergiu(new.payload, v_atual) then
    perform public.integration_os_registrar_revisao(
      new.entity_id, new.destination,
      public.integration_os_motivo(v_os, new.destination, new.event), v_atual);
  end if;
  -- Trocou de porta com o envio no ar: a outra linha, ainda nao enviada, espera.
  -- skip locked: se a O.S. esta sendo alterada agora, e ela que decide.
  if not v_apta then
    update public.integration_queue
       set status = 'skipped',
           last_error = 'ja enviada ao outro destino: decidir antes de reenviar'
     where event_id in (
       select q.event_id from public.integration_queue q
        where q.entity = 'service_order' and q.entity_id = new.entity_id
          and q.destination <> new.destination
          and q.destination in ('supply', 'fast_gravacoes')
          and q.event in ('os.closed', 'os.completed')
          and q.status in ('pending', 'failed', 'dead')
          for update skip locked
     );
  end if;
  return null;
end;
$function$;

revoke execute on function public.tg_integration_queue_os_envio() from public, anon, authenticated;
revoke execute on function public.tg_integration_queue_os_conferir()
  from public, anon, authenticated;
revoke execute on function public.tg_integration_queue_os_entregue()
  from public, anon, authenticated;

-- Os nomes ordenam os gatilhos: `a_` barra a linha entregue antes de `b_`.
drop trigger if exists trg_integration_queue_a_os_envio on public.integration_queue;
create trigger trg_integration_queue_a_os_envio
  before update on public.integration_queue
  for each row
  when (old.entity = 'service_order' and old.destination in ('supply', 'fast_gravacoes')
        and old.event in ('os.closed', 'os.completed'))
  execute function public.tg_integration_queue_os_envio();

drop trigger if exists trg_integration_queue_b_os_conferir on public.integration_queue;
create trigger trg_integration_queue_b_os_conferir
  before insert or update of status on public.integration_queue
  for each row
  when (new.entity = 'service_order' and new.destination in ('supply', 'fast_gravacoes')
        and new.event in ('os.closed', 'os.completed', 'os.revisar'))
  execute function public.tg_integration_queue_os_conferir();

drop trigger if exists trg_integration_queue_c_os_entregue on public.integration_queue;
create trigger trg_integration_queue_c_os_entregue
  after update of status on public.integration_queue
  for each row
  when (new.status = 'delivered' and old.status <> 'delivered'
        and new.entity = 'service_order' and new.destination in ('supply', 'fast_gravacoes')
        and new.event in ('os.closed', 'os.completed'))
  execute function public.tg_integration_queue_os_entregue();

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
    'apta', public.integration_os_apta(v_os, 'supply', 'os.closed'),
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