-- Volta da 20270110090000_cores_do_evento_em_lista.sql.
--
-- Devolve `design_os_fechada_dados` a versao da main (20270104100000) e
-- remove `design_os_cores_em_lista(text)`, que so esta migration criou. A
-- volta da E603 (20270111100000) tira o tratador e a abertura de O.S. por
-- item; rodando as duas, nesta ordem, o banco fica igual ao que esta no ar.
begin;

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

drop function if exists public.design_os_cores_em_lista(text);

commit;
