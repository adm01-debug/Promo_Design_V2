-- Desfaz 20270108100000_job_do_fast_leva_arte_e_mockup.sql.
--
-- Volta as funcoes as versoes de 20270105170000 (guarda sem mockup e sem cores)
-- e 20270104100000 (payload sem mockup/cores/pedido_numero). O adapter
-- `fast_gravacoes.ts` volta junto: e outro commit.
--
-- Nada e apagado: so `create or replace` das versoes anteriores. A
-- design_os_fechada_tentar_publicar(uuid) nao e tocada em nenhum dos dois
-- sentidos - ela so repassa para a (text).

-- 1. Reavaliacao: voltam as duas versoes de 20270105170000 - a (text) que
--    varre as pendencias com a guarda velha, e a (uuid) que so repassa.
create or replace function public.design_os_fechada_tentar_publicar(p_chave text)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_aberta record;
  v_os     public.service_orders;
  v_dados  jsonb;
  v_falta  text;
  v_ids    jsonb;
  v_id     text;
  v_feitas integer := 0;
  v_ultima text;
begin
  for v_aberta in
    select f.*
      from public.evento_publicacao_falha f
     where f.tipo = 'os.fechada'
       and f.republicado_em is null
       and f.motivo in ('arte_ausente', 'vinculo_champions_ausente', 'vinculo_item_ausente')
       and (p_chave is null or f.chave_negocio = p_chave)
     order by f.id
  loop
    v_id := null;

    select * into v_os
      from public.service_orders o
     where o.deleted_at is null
       and 'os:' || o.id::text || ':v' || coalesce(o.lock_version::text, '0') = v_aberta.chave_negocio;

    if not found then
      update public.evento_publicacao_falha f
         set republicado_em = now()
       where f.id = v_aberta.id;
      v_ultima := 'ciclo_superado';
      continue;
    end if;

    if exists (
      select 1 from public.outbox x
       where x.tipo = 'os.fechada' and x.chave_unica = v_aberta.chave_negocio
    ) then
      update public.evento_publicacao_falha f
         set republicado_em = now()
       where f.id = v_aberta.id;
      v_ultima := 'ja_publicado';
      continue;
    end if;

    begin
      v_dados := public.design_os_fechada_dados(v_os);
      v_falta := case
        when coalesce(v_dados ->> 'arte_url', '') = '' then 'arte_ausente'
        when v_os.champions_pedido_id is null then 'vinculo_champions_ausente'
        when v_os.champions_item_id is null then 'vinculo_item_ausente'
      end;

      if v_falta is not null then
        update public.evento_publicacao_falha f
           set motivo = v_falta, dados = v_dados
         where f.id = v_aberta.id
           and (f.motivo is distinct from v_falta or f.dados is distinct from v_dados);
        v_ultima := 'ainda_falta: ' || v_falta;
        continue;
      end if;

      v_ids := jsonb_build_object(
        'design_os_id',     v_os.id::text,
        'os_number',        v_os.os_number,
        'pedido_numero',    v_os.os_number,
        'champions_pedido_id', v_os.champions_pedido_id,
        'champions_item_id',   v_os.champions_item_id
      );

      v_id := public.eventos_publicar('os.fechada', 'Promo_Design_V2', v_dados, v_ids, v_aberta.chave_negocio, 1);
    exception when others then
      update public.evento_publicacao_falha f
         set motivo = left('erro_ao_publicar: ' || sqlerrm, 500), dados = coalesce(v_dados, f.dados)
       where f.id = v_aberta.id;
      v_ultima := 'erro_ao_publicar';
      continue;
    end;

    if v_id = 'sem_destino_ativo' then
      v_feitas := v_feitas + 1;
      v_ultima := 'publicado_sem_destino';
      continue;
    end if;

    update public.evento_publicacao_falha f
       set republicado_em = now(), dados = v_dados, ids = v_ids,
           evento_id = case when v_id ~ '^[0-9a-f-]{36}' then v_id::uuid else null end
     where f.id = v_aberta.id;
    v_feitas := v_feitas + 1;
    v_ultima := 'publicado';
  end loop;

  if v_ultima is null then
    return 'sem_falha_aberta';
  end if;
  if p_chave is not null then
    return v_ultima;
  end if;
  return 'reparo: ' || v_feitas || ' publicado(s), ultimo ' || v_ultima;
end;
$function$;

-- 2. Gatilho de "chegou depois": sem mockup e sem cores.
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

drop trigger if exists trg_os_fechada_arte_chegou on public.service_orders;
create trigger trg_os_fechada_arte_chegou
  after update of art_asset_id, art_file, art_file_data_url, champions_pedido_id, champions_item_id
  on public.service_orders
  for each row
  execute function public.tg_os_fechada_arte_chegou();

-- 3. Gatilho de publicacao: guarda antiga (so arte e vinculo).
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

  v_falta := case
    when coalesce(v_dados ->> 'arte_url', '') = '' then 'arte_ausente'
    when new.champions_pedido_id is null then 'vinculo_champions_ausente'
    when new.champions_item_id is null then 'vinculo_item_ausente'
  end;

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

-- 4. Payload do job: sem mockup, cores e pedido_numero (versao de 20270104100000).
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
    'art_asset_id',        _os.art_asset_id,
    'art_path',            (select a.file_path from public.assets a
                             where a.id = _os.art_asset_id),
    'art_url',             coalesce(nullif(_os.art_file, ''), _os.art_file_data_url)
  );
$function$;

-- 5. As duas funcoes novas desta migration deixam de existir. Nao ha dado
--    nelas; o que existe sao `comment`, que cai com a funcao.
drop function if exists public.design_os_fechada_falta(public.service_orders);
drop function if exists public.integration_os_cores(text);