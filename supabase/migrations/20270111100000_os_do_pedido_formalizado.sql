-- =============================================================================
-- E603: o item do pedido formalizado abre a O.S. de arte sozinha no Design.
--
-- O QUE EXISTIA
--   * `pedido.formalizado@2` (dono Promo_Champions_V2.1) chega na
--     `evento_inbox` com todos os itens: `champions_item_id`, `gifts_produto_id`,
--     `nome`, `sku`, `quantidade` e, quando ha gravacao, `personalizacoes[]`
--     com `tecnica`, `local`, `cores` e `quantidade`. Nada no Design o tratava:
--     `eventos_tratador_do_sistema(uuid)` nao existia, o roteador da inbox
--     marcava `motivo = 'sem_tratador'` e o evento ficava parado. A O.S. de
--     cada item so nascia se alguem digitasse tudo de novo na tela.
--   * `design_os_fechada_dados()` devolvia `cores` como o TEXTO de
--     `art_colors` (to_jsonb de texto), e o contrato `os.fechada@1` pede
--     array de pelo menos um item. Toda O.S. sem o campo preenchido publicava
--     um evento que o contrato recusa.
--
-- O QUE ESTA MIGRATION FAZ
--   1. `public.eventos_tratador_do_sistema(uuid)` -- o tratador do sistema
--      declarado no barramento (20261226220000, 0.20.4). Le a linha da inbox,
--      aceita `pedido.formalizado` v1/v2 e delega; o que nao e do dominio
--      responde `{"sem_tratador": true}` e o evento segue guardado, como antes.
--   2. `public.design_os_dos_itens_do_pedido(uuid)` -- abre uma O.S. por item,
--      ja preenchida: cliente, produto, quantidade, tecnica, area, cores e
--      prazo. Dono da O.S. e o membro da organizacao do Design com maior papel
--      (owner > admin > designer > approver), para a equipe enxergar pelo
--      `organization_id`; sem organizacao ou sem membro ela nasce sem dono e
--      aparece na lista de pendencias do tratador, nunca fica perdida.
--      Idempotente: o indice `uq_service_orders_item_do_pedido` garante uma
--      O.S. viva por item; reprocessar o evento nao duplica.
--   3. Nova versao de `design_os_fechada_dados()`: `cores` sai como array de
--      texto (uma cor por item, separando por virgula o texto livre que a
--      tela grava), como o contrato exige.
--
-- VOLTA: supabase/rollbacks/20270111100000_os_do_pedido_formalizado_volta.sql
-- =============================================================================

-- 1. `design_os_cores_em_lista` e a nova versao de `design_os_fechada_dados`
--    vivem em 20270112100000_cores_do_evento_em_lista.sql (a dona da mudanca).
--    Aqui so o tratador do pedido; assim a ordem das duas migrations nao importa.

-- 2. Tratador do sistema ------------------------------------------------------
create or replace function public.eventos_tratador_do_sistema(p_evento_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  i public.evento_inbox%rowtype;
begin
  select * into i from public.evento_inbox where evento_id = p_evento_id;
  if not found then
    return jsonb_build_object('sem_tratador', true);
  end if;

  if i.tipo in ('pedido.formalizado', 'pedido.formalizado@1', 'pedido.formalizado@2') then
    return public.design_os_dos_itens_do_pedido(p_evento_id);
  end if;

  return jsonb_build_object('sem_tratador', true);
end;
$function$;

comment on function public.eventos_tratador_do_sistema(uuid) is
  'E603: trata no Design o que e do dominio (pedido.formalizado abre a O.S. por item); o resto responde sem_tratador.';

revoke all on function public.eventos_tratador_do_sistema(uuid) from public, anon, authenticated;
grant execute on function public.eventos_tratador_do_sistema(uuid) to service_role;

-- 3. A O.S. por item do pedido -----------------------------------------------
create or replace function public.design_os_dos_itens_do_pedido(p_evento_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  i           public.evento_inbox%rowtype;
  v_ids       jsonb;
  v_dados     jsonb;
  v_itens     jsonb;
  v_item      jsonb;
  v_pers      jsonb;
  v_pedido_id text;
  v_empresa   text;
  v_numero    text;
  v_cliente   text;
  v_prazo     timestamptz;
  v_org       uuid;
  v_dono      uuid;
  v_os_id     uuid;
  v_os_numero text;
  v_produto   text;
  v_tecnica   text;
  v_area      text;
  v_cores     text;
  v_qtd       numeric;
  v_prazo_i   timestamptz;
  v_entrega   text;
  v_entrega_data date;
  v_prazo_j   timestamptz;
  v_prazo_tem_hora boolean := false;
  v_abertas   jsonb := '[]'::jsonb;
  v_ja        jsonb := '[]'::jsonb;
  v_sem_dono  jsonb := '[]'::jsonb;
  v_ignorados jsonb := '[]'::jsonb;
  v_motivo    text;
begin
  select * into i from public.evento_inbox where evento_id = p_evento_id;
  if not found then
    raise exception 'evento % nao esta na inbox', p_evento_id using errcode = '22023';
  end if;

  v_ids   := coalesce(i.ids, '{}'::jsonb);
  v_dados := coalesce(i.dados, '{}'::jsonb);
  v_itens := v_dados -> 'itens';
  v_pedido_id := nullif(btrim(coalesce(v_ids ->> 'champions_pedido_id', '')), '');

  if v_pedido_id is null then
    raise exception 'pedido.formalizado sem champions_pedido_id' using errcode = '22023';
  end if;
  if coalesce(jsonb_typeof(v_itens), '') <> 'array' or jsonb_array_length(v_itens) = 0 then
    raise exception 'pedido.formalizado sem itens' using errcode = '22023';
  end if;

  v_empresa := nullif(btrim(coalesce(v_ids ->> 'singu_empresa_id', '')), '');
  v_numero  := coalesce(
                 nullif(btrim(coalesce(v_dados ->> 'numero', '')), ''),
                 'PEDIDO ' || left(v_pedido_id, 8));
  v_cliente := coalesce(
                 nullif(btrim(coalesce(v_dados #>> '{cliente,nome_fantasia}', '')), ''),
                 nullif(btrim(coalesce(v_dados #>> '{cliente,razao_social}', '')), ''),
                 nullif(btrim(coalesce((v_dados -> 'cliente'::text) ->> 'razao_social', '')), ''),
                 v_empresa,
                 'PEDIDO ' || left(v_pedido_id, 8));
  v_cliente := left(v_cliente, 500);

  -- Prazo da arte: a data prometida ao cliente; sem ela, o evento. O pedido
  -- manda a data ISO, com ou sem hora; texto vazio, data invalida (mes 13, dia
  -- 45) ou formato livre caem no passo seguinte em vez de derrubar o tratador.
  begin
    v_prazo := coalesce(
                 nullif(btrim(coalesce(v_dados #>> '{prazo,entrega_prometida_ate}', '')), '')::timestamptz,
                 nullif(btrim(coalesce(v_dados ->> 'formalizado_em', '')), '')::timestamptz,
                 now());
  exception when others then
    v_prazo := now();
  end;

  -- Organizacao e dono: a equipe do Design enxerga a O.S. pelo organization_id.
  -- organizations nao tem arquivamento (nao se exclui pela API, so existe o
  -- que esta na tabela); a organizacao mais antiga e a do Design. Colunas
  -- explicitas: esta funcao roda com search_path vazio.
  select o.id into v_org
    from public.organizations o
   order by o.created_at
   limit 1;

  if v_org is not null then
    select m.user_id into v_dono
      from public.organization_members m
     where m.organization_id = v_org
       and m.arquivado_em is null
     order by case m.role
                when 'owner' then 1 when 'admin' then 2 when 'designer' then 3
                when 'approver' then 4 else 9 end,
              m.created_at
     limit 1;
  end if;

  for v_item in select value from jsonb_array_elements(v_itens)
  loop
    if nullif(btrim(coalesce(v_item ->> 'champions_item_id', '')), '') is null then
      v_ignorados := v_ignorados || jsonb_build_object(
        'motivo', 'sem_champions_item_id',
        'nome', left(coalesce(v_item ->> 'nome', ''), 200));
      continue;
    end if;

    -- Ja existe O.S. viva deste item: nao duplica, so confirma.
    select s.id into v_os_id
      from public.service_orders s
     where s.champions_item_id::text = nullif(btrim(coalesce(v_item ->> 'champions_item_id', '')), '')
       and s.deleted_at is null
       and s.status <> 'cancelada'
     limit 1;
    if found then
      v_ja := v_ja || jsonb_build_object('champions_item_id', v_item ->> 'champions_item_id', 'os_id', v_os_id);
      v_os_id := null;
      continue;
    end if;

    -- Sem dono resolvido a O.S. nao pode nascer (user_id e obrigatorio): o
    -- item aparece na resposta e o evento volta para a fila quando houver
    -- organizacao com membro. Nada e guardado pela metade.
    if v_dono is null then
      v_sem_dono := v_sem_dono || jsonb_build_object(
        'champions_item_id', v_item ->> 'champions_item_id',
        'motivo', 'organizacao_sem_membro');
      continue;
    end if;

    v_produto := coalesce(nullif(btrim(coalesce(v_item ->> 'nome', '')), ''),
                          nullif(btrim(coalesce(v_item ->> 'gifts_produto_id', '')), ''),
                          'ITEM DO PEDIDO');
    v_produto := left(v_produto, 500);

    v_qtd := coalesce((v_item ->> 'quantidade')::numeric, 0);
    if v_qtd <= 0 then
      v_ignorados := v_ignorados || jsonb_build_object(
        'champions_item_id', v_item ->> 'champions_item_id',
        'motivo', 'quantidade_zero');
      continue;
    end if;

    -- Tecnica e area: a primeira personalizacao e a principal; as demais vao
    -- para as observacoes, para nada do pedido se perder.
    v_pers    := v_item -> 'personalizacoes';
    v_tecnica := null;
    v_area    := null;
    v_cores   := null;
    if jsonb_typeof(v_pers) is distinct from 'array' then v_pers := '[]'::jsonb; end if;
    if jsonb_array_length(v_pers) > 0 then
      v_tecnica := nullif(btrim(coalesce(v_pers -> 0 ->> 'tecnica', '')), '');
      v_area    := nullif(btrim(coalesce(v_pers -> 0 ->> 'local', '')), '');
      if (v_pers -> 0 ->> 'cores') ~ '^\d+$' then
        v_cores := 'C' || (v_pers -> 0 ->> 'cores');
      end if;
    end if;

    v_tecnica := left(coalesce(v_tecnica, 'A DEFINIR'), 200);
    v_area    := coalesce(v_area, 'Personalizacao');

    -- Numero da O.S.: mesmo formato da tela (OS-AA-MM-xxxx) e a data do
    -- pedido no lugar do aleatorio, que e o que o prazo pede. Colisao cai no
    -- sorteio; o indice unico (user_id, os_number) e quem decide.
    v_os_numero := 'OS-' || to_char(v_prazo, 'YY-MM') || '-'
                   || lpad(((abs(hashtext(v_pedido_id || ':' || (v_item ->> 'champions_item_id')))) % 10000)::text, 4, '0');
    if exists (select 1 from public.service_orders s
                where s.user_id = v_dono and s.os_number = v_os_numero) then
      v_os_numero := left('OS-' || to_char(v_prazo, 'YY-MM') || '-' || lpad((floor(random() * 10000))::int::text, 4, '0'), 20);
    end if;

    -- Prazo da arte: o de hoje, mais o do item quando o pedido o separa
    -- (personalizacao propria). Nunca antes do prazo do pedido; prazo do item
    -- invalido nao quebra, vale o do pedido.
    v_prazo_i := v_prazo;
    begin
      v_prazo_i := greatest(coalesce(
                    nullif(btrim(coalesce(v_pers -> 0 ->> 'prazo', '')), '')::timestamptz,
                    v_prazo), v_prazo);
    exception when others then
      v_prazo_i := v_prazo;
    end;
    -- Data do pedido (sem hora): o dia prometido e o que o pedido leva
    -- escrito. Virar meia-noite UTC cruzaria o fuso para o dia anterior no
    -- texto da O.S.; fica meia-noite de Sao Paulo (03:00 UTC) do mesmo dia.
    v_prazo_tem_hora := v_prazo_i <> date_trunc('day', v_prazo_i);
    if not v_prazo_tem_hora then
      v_prazo_j := (v_prazo_i at time zone 'UTC')::date::timestamp at time zone 'America/Sao_Paulo';
      if v_prazo_j >= v_prazo then v_prazo_i := v_prazo_j; end if;
    end if;

    -- Prazo de entrega (coluna `delivery_date`, DATE na producao): o pedido
    -- manda a data ISO (`entrega_prometida_ate`), com ou sem hora; o
    -- `formalizado_em` e o fallback dos dois prazos. Texto vazio ou data
    -- invalida (mes 13, dia 45) cai na data de hoje, como o prazo da arte, e
    -- nao num prazo quebrado.
    v_entrega := left(coalesce(
                   nullif(btrim(coalesce(v_dados #>> '{prazo,entrega_prometida_ate}', '')), ''),
                   nullif(btrim(coalesce(v_dados ->> 'formalizado_em', '')), '')), 10);
    begin
      if v_entrega ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
        v_entrega_data := v_entrega::date;
      else
        v_entrega_data := current_date;
      end if;
    exception when others then
      v_entrega_data := current_date;
    end;

    insert into public.service_orders (
      user_id, organization_id, os_number, date, delivery_date,
      client_name, product_name, product_sku, technique, area_name,
      quantity, art_colors, observations, status,
      champions_pedido_id, champions_item_id
    ) values (
      v_dono,
      v_org,
      v_os_numero,
      current_date,
      v_entrega_data,
      v_cliente,
      v_produto,
      left(nullif(btrim(coalesce(v_item ->> 'sku', '')), ''), 100),
      v_tecnica,
      v_area,
      greatest(ceil(v_qtd)::int, 1),
      v_cores,
      left(
        'Prazo da arte: ' || to_char(case when v_prazo_tem_hora then v_prazo_i
                                            else v_prazo_i at time zone 'America/Sao_Paulo' end, 'DD/MM/YYYY')
        || case when jsonb_array_length(v_pers) > 1
           then ' | Personalizacoes: ' || (
             select string_agg(coalesce(nullif(btrim(coalesce(p ->> 'tecnica', '')), ''), 'A DEFINIR')
                               || ' em ' || coalesce(nullif(btrim(coalesce(p ->> 'local', '')), ''), 'Personalizacao')
                               || case when (p ->> 'cores') ~ '^\d+$'
                                       then ' em C' || (p ->> 'cores') || ' cores' else '' end
                               || coalesce(' (' || (p ->> 'quantidade') || ' pcs)', ''),
                               '; ')
               from jsonb_array_elements(v_pers) p)
           else '' end
        || case when nullif(btrim(coalesce(v_item ->> 'cor', '')), '') is not null
           then ' | Cor: ' || btrim(v_item ->> 'cor') else '' end
        || case when nullif(btrim(coalesce(v_item ->> 'tamanho', '')), '') is not null
           then ' | Tamanho: ' || btrim(v_item ->> 'tamanho') else '' end
        || case when (v_item ->> 'fornecimento') is not null
           then ' | Fornecimento: ' || (v_item ->> 'fornecimento') else '' end
        || case when (v_item ->> 'cliente_aprova_primeira_peca') = 'true'
           then ' | Cliente aprova a primeira peca' else '' end
        || ' | Pedido ' || v_numero,
        2000),
      'aberta',
      v_pedido_id::uuid,
      (v_item ->> 'champions_item_id')::uuid
    )
    returning id into v_os_id;

    v_abertas := v_abertas || jsonb_build_object(
      'os_id', v_os_id,
      'os_number', v_os_numero,
      'champions_item_id', v_item ->> 'champions_item_id',
      'produto', v_produto,
      'quantidade', greatest(ceil(v_qtd)::int, 1),
      'prazo_da_arte', to_char(v_prazo_i at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
    v_os_id := null;
  end loop;

  v_motivo := case
                when jsonb_array_length(v_abertas) > 0 then null
                when jsonb_array_length(v_sem_dono) > 0 then 'organizacao_sem_membro'
                when jsonb_array_length(v_ja) > 0 then null
                else 'sem_item_aberto'
              end;

  return jsonb_build_object(
    'tratador', 'design_os_dos_itens_do_pedido',
    'champions_pedido_id', v_pedido_id,
    'abertas', v_abertas,
    'ja_existentes', v_ja,
    'sem_dono', v_sem_dono,
    'ignorados', v_ignorados,
    'motivo', v_motivo,
    -- Ate a #523 esta chave saia duas vezes (lista e booleano) e em jsonb valia
    -- o booleano: a lista de itens sem dono sumia da resposta. Agora sem_dono e
    -- so a lista, e quem quiser o aviso simples usa o motivo.
    'organizacao_sem_membro', (v_motivo = 'organizacao_sem_membro')
  );
end;
$function$;

comment on function public.design_os_dos_itens_do_pedido(uuid) is
  'E603: abre a O.S. de arte no Design por item do pedido formalizado, ja preenchida e idempotente.';

revoke all on function public.design_os_dos_itens_do_pedido(uuid) from public, anon, authenticated;
grant execute on function public.design_os_dos_itens_do_pedido(uuid) to service_role;
