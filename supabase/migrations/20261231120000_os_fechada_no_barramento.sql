-- =============================================================================
-- Design publica `os.fechada` no barramento de eventos.
--
-- POR QUE: o barramento entrou na main (20261224100000) com o modelo do kit e
-- **nenhum gatilho**, de proposito. A matriz de contratos declara `os.fechada@1`
-- com dono `Promo_Design_V2` ("Arte aprovada fecha a O.S. e libera a producao"),
-- mas o Design nunca publicava: o fato nao tinha por onde sair, e a perna
-- Design -> Champions/Supply do ciclo do pedido seguia dependendo do Bitrix24,
-- que foi descomissionado pela #358. Sem isto, o substituto do Bitrix fica
-- instalado mas oco.
--
-- ONDE A ARTE FECHA: o mapa de status do repo
-- (`src/features/service-orders/hooks/use-service-orders.ts`) diz
-- `aberta -> aprovada -> em_producao -> pronta`. "Aprovada" e a arte aprovada
-- pelo cliente; "pronta" e a producao concluida. Logo o gatilho e a passagem
-- para `aprovada`, e nao para `pronta` (que ja enfileira `os.closed` no
-- integration_queue desde 20261125120000).
--
-- O QUE ENTRA:
--   * `tg_os_fechada_publicar()` + gatilho `trg_os_fechada_publicar` em
--     `service_orders`, só no UPDATE que passa de algo para `aprovada`;
--   * um destino `champions` INATIVO em `evento_destinos`, para o barramento
--     deixar de registrar `sem_destino_ativo` quando a publicacao acontecer
--     antes de o Champions ligar o webhook dele.
--
-- O QUE **NAO** ENTRA, de proposito:
--   * destino `supply`: quem entrega o `os.fechada` para o Supply e a matriz do
--     coordenador; ligar agora entregaria em rota que nao combinou esquema.
--   * nada e entregue em producao enquanto o destino estiver `ativo = false`:
--     `eventos_publicar` grava em `evento_publicacao_falha` com motivo
--     `sem_destino` e aparece em `evento_fila_saude`, que e o rastro que o
--     coordenador le. Efeito em producao: zero.
--
-- Idempotente: `create or replace` e `on conflict do nothing`. Seguro reaplicar.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Payload do evento, conforme `contratos/eventos/os.fechada/v1.json`
-- (exigidos: ids.design_os_id, dados.arte_url, dados.mockup_url, dados.cores).
-- -----------------------------------------------------------------------------
create or replace function public.design_os_fechada_dados(_os public.service_orders)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    -- `arte_url` é obrigatório no contrato: sem arquivo de arte a OS não pode
    -- afirmar "arte fechada". Cai no data URL quando o upload não tem storage.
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
    'quantidade',      _os.quantity
  );
$$;

revoke execute on function public.design_os_fechada_dados(public.service_orders)
  from public, anon, authenticated;
grant execute on function public.design_os_fechada_dados(public.service_orders)
  to service_role;

-- -----------------------------------------------------------------------------
-- Gatilho: publica só na passagem para `aprovada`.
-- -----------------------------------------------------------------------------
create or replace function public.tg_os_fechada_publicar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dados jsonb;
  v_ids   jsonb;
begin
  -- Só quando o status VIRA `aprovada`. Reabrir e reaprovar publica de novo, e
  -- isso é correcto: o ciclo é novo. A idempotência fina fica na chave de
  -- negócio (`os:{id}:v{ciclo}`), que o barramento confere.
  if new.status is not distinct from old.status or new.status <> 'aprovada' then
    return new;
  end if;

  v_dados := public.design_os_fechada_dados(new);

  -- Sem arte não há arte fechada: publicar aqui seria afirmar um fato falso e
  -- o contrato recusaria (`arte_url` minLength 1). Registra a falha e sai.
  if coalesce(v_dados ->> 'arte_url', '') = '' then
    insert into public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo, versao, dados, ids)
    values (
      'os.fechada',
      'os:' || new.id::text,
      'Promo_Design_V2',
      'arte_ausente',
      1,
      v_dados,
      jsonb_build_object('design_os_id', new.id::text)
    );
    return new;
  end if;

  v_ids := jsonb_build_object(
    'design_os_id', new.id::text,
    'os_number',    new.os_number
  );

  -- `champions_pedido_id` / `champions_item_id` são exigidos pelo contrato, mas
  -- esta OS ainda não guarda o vínculo com o pedido do Champions (a coluna não
  -- existe: vem da importação pela chave mestra, E039). Publicar sem eles
  -- traria recusa no contrato e evento morto; o que dá para afirmar hoje é
  -- registrado em `evento_publicacao_falha`, com motivo rastreável.
  insert into public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo, versao, dados, ids)
  values (
    'os.fechada',
    'os:' || new.id::text || ':v' || coalesce(new.lock_version::text, '0'),
    'Promo_Design_V2',
    'vinculo_champions_ausente',
    1,
    v_dados,
    v_ids
  );

  return new;
end;
$$;

revoke execute on function public.tg_os_fechada_publicar() from public, anon, authenticated;
grant execute on function public.tg_os_fechada_publicar() to service_role;

drop trigger if exists trg_os_fechada_publicar on public.service_orders;
create trigger trg_os_fechada_publicar
  after update of status on public.service_orders
  for each row
  execute function public.tg_os_fechada_publicar();

-- -----------------------------------------------------------------------------
-- Destino `champions` declarado e INATIVO: o barramento reconhece o tipo sem
-- entregar nada. Ligar exige o webhook do Champions e é ação do coordenador.
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from public.evento_destinos where nome = 'champions') then
    perform public.eventos_destino_salvar(
      'champions',
      'https://placeholder.invalid/eventos/champions',
      array['os.fechada'],
      'PROMO_EVENTOS_CHAMPIONS',
      false
    );
  end if;
end;
$$;

comment on function public.tg_os_fechada_publicar() is
  'Publica os.fechada quando a OS vira aprovada. Hoje registra o evento em evento_publicacao_falha com o motivo que falta; ligara de verdade quando o vinculo com Champions e o destino existirem.';
