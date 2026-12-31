-- =============================================================================
-- Cores do evento de fechamento da O.S. em lista (contrato `os.fechada@1`).
--
-- O QUE EXISTIA
--   `design_os_fechada_dados()` devolvia `cores` como o TEXTO de
--   `art_colors` (to_jsonb de texto), e o contrato pede lista de pelo menos um
--   item. O evento da O.S. sem cor preenchida era recusado pelo destino.
--
-- O QUE ESTA MIGRATION FAZ
--   `public.design_os_cores_em_lista(text)` -- `art_colors` e texto livre
--   separado por virgula; devolve um array JSON sem repetir e sem vazio, e
--   `null` quando nao ha cor. So leitura, sem efeito: e a funcao que a
--   `design_os_fechada_dados` e o tratador do pedido usam.
--
-- VOLTA: supabase/rollbacks/20270110090000_cores_do_evento_em_lista_volta.sql
-- =============================================================================

create or replace function public.design_os_cores_em_lista(_texto text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case
    when coalesce(btrim(_texto), '') = '' then null
    else coalesce((
      select jsonb_agg(c order by min_pos)
        from (
          select btrim(t.cor) as c, min(t.pos) as min_pos
            from unnest(string_to_array(_texto, ',')) with ordinality as t(cor, pos)
           where btrim(t.cor) <> ''
           group by btrim(t.cor)
        ) s
    ), null)
  end;
$$;

revoke all on function public.design_os_cores_em_lista(text) from public, anon, authenticated;
grant execute on function public.design_os_cores_em_lista(text) to service_role;

-- Nova versao de `design_os_fechada_dados()`: `cores` sai como lista JSON
-- (uma cor por item, separando por virgula o texto livre que a tela grava),
-- como o contrato `os.fechada@1` pede. O resto da funcao e a versao em vigor
-- (20270104100000), inclusive `arte_url` pelo acervo e os vinculos do pedido.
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
    'cores',           coalesce(public.design_os_cores_em_lista(_os.art_colors), '[]'::jsonb),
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
