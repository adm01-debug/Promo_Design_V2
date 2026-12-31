-- Volta da 20270111100000_os_do_pedido_formalizado.sql (E603).
--
-- Desfaz SO o que esta migration criou: remove o tratador do sistema e a
-- abertura automatica de O.S. por item do pedido, e devolve
-- `design_os_fechada_dados` a versao da main (20270108100000), que le `cores`
-- com `to_jsonb(_os.art_colors)`.
--
-- Nada e apagado do trabalho que ja aconteceu: as O.S. abertas pela rotina
-- continuam existindo com o pedido nos vinculos (a tela continua mostrando),
-- e os eventos de `os.fechada` ja publicados na outbox nao mudam.
begin;

drop function if exists public.design_os_dos_itens_do_pedido(uuid);
drop function if exists public.eventos_tratador_do_sistema(uuid);

create or replace function public.design_os_fechada_dados(_os public.service_orders)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select jsonb_build_object(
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

-- `design_os_cores_em_lista` fica: e leitura de texto, sem efeito, e nenhuma
-- versao anterior da main a chamava por outro nome.

commit;
