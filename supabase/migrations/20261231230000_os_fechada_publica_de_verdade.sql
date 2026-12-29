-- =============================================================================
-- `os.fechada` passa a ser PUBLICADO no barramento, nao so registrado como falha.
--
-- POR QUE: a 20261231120000 pos o gatilho, mas ele se recusa a publicar e grava
-- em `evento_publicacao_falha` com `vinculo_champions_ausente`, porque na epoca a
-- O.S. nao guardava o pedido do Champions. Isso mudou: a 20261231210000 criou
-- `service_orders.champions_pedido_id` e `champions_item_id`, exigidos pelo
-- contrato `os.fechada@1`. Sem esta migration o barramento fica instalado, com 0
-- linhas, e a perna Design -> Supply continua sem substituto do Bitrix24 (E292).
--
-- O QUE ENTRA:
--   * `design_os_fechada_dados()` passa a levar `champions_pedido_id` e
--     `champions_item_id` (o contrato exige);
--   * `tg_os_fechada_publicar()` chama `eventos_publicar` em vez de registrar
--     falha, e so registra falha quando falta mesmo o que o contrato exige;
--   * a chave de negocio passa a ter o `lock_version` (`os:{id}:v{n}`), como o
--     comentario da 20261231120000 ja dizia: reabrir e reaprovar e ciclo novo.
--
-- DESTINO: nenhum e criado aqui, de proposito. A decisao de negocio
-- (`docs/pendencias/PND-10-webhooks-erp.md` item 4) e que a O.S. fechada tem um
-- destino so, o Fast Gravacoes; e o endereco e o segredo do destino sao
-- configuracao, nao codigo. Sem destino ativo `eventos_publicar` grava
-- `sem_destino` e devolve `sem_destino_ativo`: o fato fica rastreado e o dia em
-- que o destino for cadastrado ele comeca a sair sozinho. Inventar aqui uma URL
-- seria pior que faltar.
--
-- Idempotente: `create or replace`, `add column if not exists`, `on conflict do
-- nothing`. Seguro reaplicar.
--
-- VOLTA (desfaz esta migration, nao a 20261231120000):
--   delete from public.evento_destinos where nome = 'design.os-fechada';
--   create or replace function public.tg_os_fechada_publicar() ...a versao da 20261231120000...
--   -- e `design_os_fechada_dados` sem os dois campos do Champions
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Payload com o vinculo do Champions (o contrato o exige).
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 2. Gatilho: publica de verdade quando vira `aprovada`.
-- -----------------------------------------------------------------------------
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
  -- So na passagem para `aprovada` (arte aprovada pelo cliente). Reabrir e
  -- reaprovar publica de novo: a chave leva o `lock_version`, entao e ciclo novo.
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

  -- O que o contrato exige e que a O.S. pode nao ter. Falta -> registra o motivo
  -- (rastro visivel em `evento_fila_saude`) e sai, em vez de afirmar um fato falso.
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

  -- O que sobrar de problema no caminho (destino sem segredo, contrato recusado)
  -- NAO pode derrubar a mudanca de status da O.S.: o usuario clicou em "aprovada".
  -- A falha vai para a tabela de falhas e a O.S. segue aprovada.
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

comment on function public.tg_os_fechada_publicar() is
  'Publica os.fechada quando a O.S. vira aprovada. Sem arte ou sem vinculo do Champions registra o motivo em evento_publicacao_falha e nao publica.';
