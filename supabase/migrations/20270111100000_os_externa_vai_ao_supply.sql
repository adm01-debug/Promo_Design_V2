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