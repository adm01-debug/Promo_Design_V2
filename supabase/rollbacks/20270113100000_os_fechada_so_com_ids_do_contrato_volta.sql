-- 20270113100000_os_fechada_so_com_ids_do_contrato_volta.sql
-- Desfaz a 20270113100000: devolve o `tg_os_fechada_publicar` como estava
-- em 20270108100000_job_do_fast_leva_arte_e_mockup (com os_number e
-- pedido_numero em `ids`). Nao apaga dado: os eventos ja gravados ficam.
begin;

create or replace function public.tg_os_fechada_publicar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_dados jsonb;
  v_ids   jsonb;
  v_chave text;
  v_falta text;
begin
  if new.status is not distinct from old.status or new.status <> 'aprovada' then
    return new;
  end if;

  v_dados := public.design_os_fechada_dados(new::public.service_orders);
  v_chave := 'os:' || new.id::text || ':v' || coalesce(new.lock_version::text, '0');
  v_ids   := jsonb_build_object(
    'design_os_id',     new.id::text,
    'os_number',        new.os_number,
    'pedido_numero',    new.os_number,
    'champions_pedido_id', new.champions_pedido_id,
    'champions_item_id',   new.champions_item_id
  );

  v_falta := public.design_os_fechada_falta(new::public.service_orders);

  if v_falta is not null then
    insert into public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo, versao, dados, ids)
    values ('os.fechada', v_chave, 'Promo_Design_V2', v_falta, 1, v_dados, v_ids)
    on conflict do nothing;
    return new;
  end if;

  begin
    perform public.eventos_publicar(
      'os.fechada', 'Promo_Design_V2', v_dados, v_ids, v_chave, 1
    );
  exception when others then
    insert into public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo, versao, dados, ids)
    values ('os.fechada', v_chave, 'Promo_Design_V2', 'erro_ao_publicar: ' || sqlerrm, 1, v_dados, v_ids)
    on conflict do nothing;
  end;

  return new;
end;
$function$;

revoke execute on function public.tg_os_fechada_publicar() from public, anon, authenticated;
grant execute on function public.tg_os_fechada_publicar() to service_role;

commit;