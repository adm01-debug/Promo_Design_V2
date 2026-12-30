-- Volta da 20270105170000_falha_de_os_volta_para_a_fila.sql.
-- Desfaz so esta migration: a 20270105110000 volta a ser a versao em vigor
-- (funcao uuid por chave atual, gatilho exigindo status aprovada).
drop function if exists public.design_os_fechada_tentar_publicar(text);

create or replace function public.tg_os_fechada_arte_chegou()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.art_asset_id is not distinct from old.art_asset_id
     and new.art_file is not distinct from old.art_file
     and new.art_file_data_url is not distinct from old.art_file_data_url
     and new.champions_pedido_id is not distinct from old.champions_pedido_id
     and new.champions_item_id is not distinct from old.champions_item_id then
    return new;
  end if;

  if new.status <> 'aprovada' then
    return new;
  end if;

  begin
    perform public.design_os_fechada_tentar_publicar(new.id);
  exception when others then
    null;
  end;

  return new;
end;
$function$;
