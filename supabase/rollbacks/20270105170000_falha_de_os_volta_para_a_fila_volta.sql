-- Volta da 20270105170000_falha_de_os_volta_para_a_fila.sql.
-- Desfaz so esta migration: a 20270105110000 volta a ser a versao em vigor
-- (retomada pela chave ATUAL da O.S. e gatilho exigindo status aprovada).
drop trigger if exists trg_os_fechada_arte_chegou on public.service_orders;

drop function if exists public.design_os_fechada_tentar_publicar(text);

create or replace function public.design_os_fechada_tentar_publicar(p_os_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_os     public.service_orders;
  v_chave  text;
  v_aberta record;
  v_dados  jsonb;
  v_falta  text;
  v_ids    jsonb;
  v_id     text;
begin
  select * into v_os from public.service_orders where id = p_os_id;
  if not found then
    return 'os_inexistente';
  end if;

  v_chave := 'os:' || v_os.id::text || ':v' || coalesce(v_os.lock_version::text, '0');

  -- So reabre a falha da chave atual: reabrir e reaprovar e outro ciclo.
  select * into v_aberta
    from public.evento_publicacao_falha f
   where f.tipo = 'os.fechada'
     and f.chave_negocio = v_chave
     and f.republicado_em is null
     and f.motivo in ('arte_ausente', 'vinculo_champions_ausente', 'vinculo_item_ausente')
   order by f.id desc
   limit 1;

  if not found then
    return 'sem_falha_aberta';
  end if;

  -- Mesma regra do gatilho: recompoe a partir da O.S. viva, nunca dos dados
  -- guardados no fechamento (que levam rte_url vazio por definicao).
  v_dados := public.design_os_fechada_dados(v_os);
  v_falta := case
    when coalesce(v_dados ->> 'arte_url', '') = '' then 'arte_ausente'
    when v_os.champions_pedido_id is null then 'vinculo_champions_ausente'
    when v_os.champions_item_id is null then 'vinculo_item_ausente'
  end;

  if v_falta is not null then
    if v_falta = v_aberta.motivo then
      return 'ainda_falta: ' || v_falta;
    end if;
    update public.evento_publicacao_falha
       set motivo = v_falta, dados = v_dados
     where id = v_aberta.id;
    return 'ainda_falta: ' || v_falta;
  end if;

  v_ids := jsonb_build_object(
    'design_os_id',     v_os.id::text,
    'os_number',        v_os.os_number,
    'pedido_numero',    v_os.os_number,
    'champions_pedido_id', v_os.champions_pedido_id,
    'champions_item_id',   v_os.champions_item_id
  );

  -- Mesmo tratamento do gatilho: problema no caminho nao derruba quem anexou a arte.
  begin
    v_id := public.eventos_publicar('os.fechada', 'Promo_Design_V2', v_dados, v_ids, v_chave, 1);
  exception when others then
    update public.evento_publicacao_falha
       set motivo = 'erro_ao_publicar: ' || sqlerrm, dados = v_dados
     where id = v_aberta.id;
    return 'erro_ao_publicar';
  end;

  update public.evento_publicacao_falha
     set republicado_em = now(), dados = v_dados, ids = v_ids,
         evento_id = case when v_id ~ '^[0-9a-f-]{36}$' then v_id::uuid else null end
   where id = v_aberta.id;

  return case when v_id = 'sem_destino_ativo' then 'publicado_sem_destino' else 'publicado' end;
end;
$function$;

revoke all on function public.design_os_fechada_tentar_publicar(uuid) from public, anon;
grant execute on function public.design_os_fechada_tentar_publicar(uuid) to authenticated, service_role;

comment on function public.design_os_fechada_tentar_publicar(uuid) is
  'E292: quando a arte (ou o vinculo do Champions) chega depois do fechamento, reavalia a falha aberta e publica se o contrato estiver completo. Devolve publicado / publicado_sem_destino / ainda_falta: <motivo> / sem_falha_aberta.';

create or replace function public.tg_os_fechada_arte_chegou()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  -- So quando algo que o contrato exige deixou de faltar.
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

  -- Falha no caminho nao pode impedir a arte de ser gravada.
  begin
    perform public.design_os_fechada_tentar_publicar(new.id);
  exception when others then
    null;
  end;

  return new;
end;
$function$;

revoke execute on function public.tg_os_fechada_arte_chegou() from public, anon, authenticated;
grant execute on function public.tg_os_fechada_arte_chegou() to service_role;

drop trigger if exists trg_os_fechada_arte_chegou on public.service_orders;
create trigger trg_os_fechada_arte_chegou
  after update of art_asset_id, art_file, art_file_data_url, champions_pedido_id, champions_item_id
  on public.service_orders
  for each row
  execute function public.tg_os_fechada_arte_chegou();
