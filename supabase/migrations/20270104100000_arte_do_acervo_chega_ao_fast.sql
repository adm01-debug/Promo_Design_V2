-- =============================================================================
-- A arte guardada no acervo passa a fechar a O.S. e a chegar ao Fast.
--
-- POR QUE: o Design deixou de guardar a arte em `art_file` (coluna de texto) e
-- passou a guardá-la no acervo, em `assets` (bucket privado `assets`, 234 artes
-- carregadas). A O.S. aponta para ela por `service_orders.art_asset_id`, e essa
-- é a única origem de arte preenchida em produção.
--
-- O QUE ESTAVA QUEBRADO (medido em producao, 20 O.S.):
--   * `art_file` = 0, `art_file_data_url` = 0, `art_asset_id` = 0 (nenhuma O.S.
--     tinha arte ainda), e as duas funcoes de payload liam SOMENTE `art_file` /
--     `art_file_data_url`. Ligar uma arte do acervo a uma O.S. nao mudaria nada:
--       - `design_os_fechada_dados()` devolveria `arte_url` vazio e o gatilho
--         registraria `arte_ausente` (unico motivo em `evento_publicacao_falha`);
--       - `integration_os_payload()` (usado por `os.closed` -> fast_gravacoes)
--         NUNCA levou campo de arte nenhum, entao o Fast recebia a O.S. sem
--         como buscar a arte. Era o defeito que deixava a E729 sem efeito
--         ponta a ponta: a arte entrava no Design e nao saia.
--
-- O QUE ENTRA:
--   * `design_os_fechada_dados()`: `arte_url` cai em `art_asset_id` antes do
--     data URL. `art_file` (texto do usuario) continua com prioridade porque e
--     o que ja era aceito; o acervo entra como a origem real de hoje.
--   * `integration_os_payload()`: passa a levar `art_path` e `art_asset_id`.
--     `art_path` e o caminho do objeto no bucket, como o contrato exige
--     ("arquivo no armazenamento do dono; nunca o arquivo dentro do evento").
--     O bucket e privado, entao o consumidor assina com o SDK oficial
--     (`createSignedUrl`), e nao aqui: assinar exigiria reimplementar em SQL a
--     assinatura do Storage, que nao tem teste neste repo.
--   * `arte_url` do evento passa a receber o mesmo caminho (`assets/<path>`)
--     quando a arte vem do acervo, em vez do vazio.
--
-- Idempotente: `create or replace` das duas funcoes, nada de DDL destrutivo.
-- Volta: `supabase/rollbacks/20270104100000_arte_do_acervo_chega_ao_fast.sql`.
-- =============================================================================

create or replace function public.design_os_fechada_dados(_os public.service_orders)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select jsonb_build_object(
    -- `arte_url` e obrigatorio no contrato: sem arquivo de arte a OS nao pode
    -- afirmar "arte fechada". Ordem: texto informado pelo usuario, acervo, data URL.
    'arte_url',        coalesce(
                         nullif(_os.art_file, ''),
                         case when _os.art_asset_id is not null
                              then 'assets/' || (select a.file_path from public.assets a
                                                  where a.id = _os.art_asset_id)
                         end,
                         _os.art_file_data_url,
                         ''),
    'mockup_url',      coalesce(_os.mockup_image_url, ''),
    'cores',           coalesce(to_jsonb(_os.art_colors), '[]'::jsonb),
    'pedido_numero',   _os.os_number,
    'aprovado_em',     to_char(_os.updated_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'execucao',        _os.execucao,
    'cliente_nome',    _os.client_name,
    'cliente_empresa', _os.client_company,
    'produto_nome',    _os.product_name,
    'produto_sku',     _os.product_sku,
    'tecnica',         _os.technique,
    'quantidade',      _os.quantity,
    'champions_pedido_id', _os.champions_pedido_id,
    'champions_item_id',   _os.champions_item_id
  );
$function$;

revoke execute on function public.design_os_fechada_dados(public.service_orders)
  from public, anon, authenticated;
grant execute on function public.design_os_fechada_dados(public.service_orders)
  to service_role;

-- -----------------------------------------------------------------------------
-- Payload do `os.closed` / `os.completed` para o Fast Gravacoes.
-- Acrescenta a arte do acervo; o resto do payload fica igual.
-- -----------------------------------------------------------------------------
create or replace function public.integration_os_payload(_os public.service_orders)
returns jsonb
language sql
stable
security definer
set search_path = 'public'
as $function$
  select jsonb_build_object(
    'os_id',               _os.id,
    'os_number',           _os.os_number,
    'status',              _os.status,
    'client_name',         _os.client_name,
    'client_company',      _os.client_company,
    'client_email',        _os.client_email,
    'client_phone',        _os.client_phone,
    'product_name',        _os.product_name,
    'product_sku',         _os.product_sku,
    'product_material',    _os.product_material,
    'technique',           _os.technique,
    'fg_technique_id',     public.integration_fg_technique(_os.technique),
    'quantity',            _os.quantity,
    'delivery_date',       _os.delivery_date,
    'observations',        _os.observations,
    'execucao',            _os.execucao,
    'champions_pedido_id', _os.champions_pedido_id,
    'champions_item_id',   _os.champions_item_id,
    'organization_id',     _os.organization_id,
    'owner_email',         (select u.email from auth.users u where u.id = _os.user_id),
    'created_at',          _os.created_at,
    'updated_at',          _os.updated_at,
    -- Arte para gravacao. `art_path` e o caminho no bucket privado `assets`;
    -- o consumidor assina. `art_url` cobre o arquivo de texto e o data URL que
    -- o usuario ja podia informar antes do acervo existir.
    'art_asset_id',        _os.art_asset_id,
    'art_path',            (select a.file_path from public.assets a
                             where a.id = _os.art_asset_id),
    'art_url',             coalesce(nullif(_os.art_file, ''), _os.art_file_data_url)
  );
$function$;

comment on function public.integration_os_payload(public.service_orders) is
  'Payload de os.closed/os.completed. Leva a arte do acervo (art_asset_id + art_path) desde 20270104100000; antes o Fast recebia a O.S. sem como buscar a arte.';
