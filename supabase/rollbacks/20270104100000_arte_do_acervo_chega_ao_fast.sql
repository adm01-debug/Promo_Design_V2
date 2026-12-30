-- Volta 20270104100000: as duas funcoes voltam a ler so `art_file` /
-- `art_file_data_url` e o payload do Fast deixa de levar a arte.
-- Nao apaga dado: as O.S. que apontam para o acervo continuam apontando.

create or replace function public.design_os_fechada_dados(_os public.service_orders)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select jsonb_build_object(
    'arte_url',        coalesce(_os.art_file, _os.art_file_data_url, ''),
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
    'updated_at',          _os.updated_at
  );
$function$;
