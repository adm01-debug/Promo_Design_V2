-- 20270113100000_os_fechada_so_com_ids_do_contrato.sql
-- E603: o evento `os.fechada` volta a caber no contrato oficial `os.fechada@1`.
--
-- O publicador `tg_os_fechada_publicar` gravava em `ids` tambem `os_number` e
-- `pedido_numero`. O contrato `os.fechada@1` (contratos.gerado.ts, 97 contratos)
-- so admite em `ids`: design_os_id, champions_pedido_id, champions_item_id,
-- gifts_area_id e fast_ordem_id, com additionalProperties=false. O numero da
-- O.S. ja vai em `dados.pedido_numero` (design_os_fechada_dados), que o
-- contrato aceita por additionalProperties=true. Um publicador e so o dono do
-- evento; corrigir o contrato oficial do kit (outro repositorio) nao e preciso.
--
-- Os dois ids saem do `ids` do publicador (e da falha registrada). Nenhum
-- adapter le `ids`: o payload do job (integration_os_payload) continua levando
-- os_number e pedido_numero.
--
-- NAO TOCA no envio: se produtor continuar fora do contrato, a guarda de
-- `eventos_publicar` (contrato do kit) faz o seu papel conforme o modo.
-- Aplicada apos 20270112100000.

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
  -- E603: so os ids do contrato os.fechada@1 (additionalProperties=false).
  -- O numero da O.S. vai em dados.pedido_numero; os_number nao e campo do
  -- contrato em ids e fica de fora (os dados que o contrato nao prevê sao
  -- tolerados: additionalProperties=true).
  v_ids   := jsonb_build_object(
    'design_os_id',        new.id::text,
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