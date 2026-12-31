-- =============================================================================
-- E292 (parte 2 de 2): o job que vai ao Fast leva arte, mockup, cores e o
-- numero do pedido -- e a O.S. so fecha quando o contrato tem o que exige.
--
-- O QUE MEDI EM PRODUCAO (30/12/2026, so leitura):
--   * 20 O.S.; 1 com arte do acervo (`art_asset_id`), 0 com `mockup_image_url`,
--     0 com `art_colors`, 0 com `champions_pedido_id`;
--   * `evento_destinos` = 0, `outbox` = 0, `evento_inbox` = 0.
--
-- O QUE ESTAVA QUEBRADO
--   1. `public.integration_os_payload()` ja levava `art_asset_id`, `art_path` e
--      `art_url` (20270104100000), mas o adapter `fast_gravacoes.ts` declara
--      `OsPayload` sem nenhum desses campos e monta o corpo do job com uma
--      lista fixa: `order_number, client, product, quantity, technique_id,
--      priority, scheduled_date, external_ref, notes`. Ou seja: a arte chegava
--      ao barramento e era DESCARTADA no envio. O Fast recebia a O.S. e nao
--      tinha como buscar a arte nem o mockup aprovado.
--   2. `priority` era literal `"high"` para toda O.S. O dono nunca disse que
--      toda arte aprovada e urgente; prioridade fixa destroi a ordenacao da
--      fila de gravacao.
--   3. A guarda de publicacao (`tg_os_fechada_publicar`, refeita em
--      20270105110000) confere so `arte_url` e o vinculo do Champions. Ela NAO
--      confere `mockup_url` nem `cores`, que o contrato `os.fechada@1` exige
--      dos DOIS lados: `required: [arte_url, mockup_url, cores]`, com
--      `cores.minItems = 1`. Resultado: O.S. com arte e sem mockup publica um
--      evento que o contrato recusa, e o Fast recebe um aviso incompleto.
--
-- O QUE ESTA MIGRATION FAZ
--   a) `integration_os_payload` passa a levar `mockup_url`, `cores` (array de
--      texto, uma cor por item - `art_colors` e texto livre separado por
--      virgula) e `pedido_numero`. Os nomes sao os do contrato, para o adapter
--      nao precisar traduzir e para quem le a fila reconhecer o campo.
--   b) a guarda passa a conferir `mockup_url` e `cores`; falta -> motivo novo
--      (`mockup_ausente`, `cores_ausentes`) em `evento_publicacao_falha`, em
--      vez de publicar evento invalido. A funcao de reavaliacao
--      `design_os_fechada_tentar_publicar(text)` -- a que VARRE as pendencias,
--      confere `outbox` (`ja_publicado`) e trata ciclo superado -- recebe as
--      mesmas condicoes. A `(uuid)` e so repasse para ela e NAO e tocada aqui,
--      para nao existirem dois caminhos com regras diferentes. O
--      gatilho `trg_os_fechada_arte_chegou` passa a reagir tambem a mockup e
--      cores, senao anexar o mockup depois do fechamento nao republica nada.
--
-- O QUE NAO ENTRA AQUI (e por que)
--   * Prioridade: nao existe fonte na O.S. para ela (`service_orders` nao tem
--     coluna de prioridade, e inventar uma seria regra de negocio sem dono).
--     Fica a cargo do adapter, que passa a mandar so a prioridade que a O.S.
--     declarar -- ver `adapters/fast_gravacoes.ts` no mesmo PR.
--   * Cadastro do destino (`evento_destinos`): e ato dos donos dos dois
--     sistemas, ver 20270105100000. Sem ele o evento fica em `sem_destino`.
--
-- Idempotente: `create or replace`, `drop trigger if exists` + `create`.
-- Volta: supabase/rollbacks/20270108100000_job_do_fast_leva_arte_e_mockup_volta.sql
-- REGRA 8: funcao de banco em producao -- a PR fica aberta para o dono.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. `art_colors` e texto livre ("azul, branco / preto"); o contrato pede
--    array de string. Vem ANTES do payload, que chama esta funcao.
-- -----------------------------------------------------------------------------
create or replace function public.integration_os_cores(_texto text)
returns jsonb
language sql
immutable
set search_path = ''
as $function$
  select coalesce(
    (
      select jsonb_agg(trim(c) order by ord)
        from unnest(
               regexp_split_to_array(coalesce(_texto, ''), '[,;/\n\r]+')
             ) with ordinality as t(c, ord)
       where trim(c) <> ''
    ),
    '[]'::jsonb
  );
$function$;

comment on function public.integration_os_cores(text) is
  'Converte art_colors (texto livre) no array de cores do contrato os.fechada@1. Texto vazio vira [].';

revoke execute on function public.integration_os_cores(text) from public, anon, authenticated;
grant execute on function public.integration_os_cores(text) to service_role;

-- -----------------------------------------------------------------------------
-- 2. Payload do job: acrescenta mockup, cores e numero do pedido.
--    O resto fica exatamente igual ao de 20270104100000.
-- -----------------------------------------------------------------------------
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
    'art_url',             coalesce(nullif(_os.art_file, ''), _os.art_file_data_url),
    -- Nomes iguais aos do contrato `os.fechada@1`, para o adapter copiar sem
    -- traduzir e para quem inspeciona a fila reconhecer o campo.
    'mockup_url',          coalesce(nullif(_os.mockup_image_url, ''), ''),
    'cores',               coalesce(public.integration_os_cores(_os.art_colors), '[]'::jsonb),
    'pedido_numero',       _os.os_number
  );
$function$;

comment on function public.integration_os_payload(public.service_orders) is
  'Payload de os.closed/os.completed. Leva arte do acervo (art_asset_id/art_path/art_url), mockup_url, cores e pedido_numero desde 20270108100000; sem eles o job do Fast chegava sem como buscar a arte.';

revoke execute on function public.integration_os_payload(public.service_orders)
  from public, anon, authenticated;
grant execute on function public.integration_os_payload(public.service_orders)
  to service_role;

-- -----------------------------------------------------------------------------
-- 3. A guarda confere o que o contrato exige dos DOIS dados que faltavam.
--    Mesma assinatura e mesmo retorno de `design_os_fechada_dados`; o gatilho e
--    a reavaliacao continuam chamando so a funcao.
--    Motivo da falta fica centralizado aqui para o gatilho e para a
--    reavaliacao nao divergirem.
-- -----------------------------------------------------------------------------
create or replace function public.design_os_fechada_falta(_os public.service_orders)
returns text
language sql
stable
security definer
set search_path = ''
as $function$
  select case
    when coalesce(nullif(_os.art_file, ''), nullif(_os.art_file_data_url, ''), '') = ''
     and _os.art_asset_id is null then 'arte_ausente'
    when coalesce(nullif(_os.mockup_image_url, ''), '') = '' then 'mockup_ausente'
    when coalesce(public.integration_os_cores(_os.art_colors), '[]'::jsonb) = '[]'::jsonb
      then 'cores_ausentes'
    when _os.champions_pedido_id is null then 'vinculo_champions_ausente'
    when _os.champions_item_id is null then 'vinculo_item_ausente'
  end;
$function$;

comment on function public.design_os_fechada_falta(public.service_orders) is
  'O que o contrato os.fechada@1 exige e esta O.S. nao tem. null = pode publicar.';

revoke execute on function public.design_os_fechada_falta(public.service_orders)
  from public, anon, authenticated;
grant execute on function public.design_os_fechada_falta(public.service_orders)
  to service_role;

-- -----------------------------------------------------------------------------
-- 4. Gatilho de publicacao: usa a guarda nova.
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
  v_falta := public.design_os_fechada_falta(new::public.service_orders);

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
  'Publica os.fechada quando a O.S. vira aprovada. Sem arte, mockup, cores ou vinculo do Champions registra o motivo em evento_publicacao_falha e nao publica.';
-- -----------------------------------------------------------------------------
-- 5. Reavaliacao: a regra nova entra na versao que VARRE as pendencias (text),
--    que e a que realmente publica. A (uuid) e so um repasse e fica intacta.
-- -----------------------------------------------------------------------------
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
  -- So falhas ABERTAS e de arte/vinculo: motivo de erro ou de falta de destino
  -- tem outro tratamento (reexecucao e cadastro do destino).
  for v_aberta in
    select f.*
      from public.evento_publicacao_falha f
     where f.tipo = 'os.fechada'
       and f.republicado_em is null
       and f.motivo in ('arte_ausente', 'mockup_ausente', 'cores_ausentes',
                        'vinculo_champions_ausente', 'vinculo_item_ausente')
       and (p_chave is null or f.chave_negocio = p_chave)
     order by f.id
  loop
    v_id := null;

    -- A O.S. tem que existir e a falha tem que ser do ciclo ATUAL dela: falha
    -- de ciclo superado nao tem dados validos para republicar.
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

    -- Ja saiu da outbox por outro caminho: a falha e a copia velha do estado.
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
      -- E292: a mesma guarda do gatilho, agora dentro do reparo.
      v_falta := public.design_os_fechada_falta(v_os);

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
      -- Nao derruba o reparo das outras O.S. Nem derruba quem anexou a arte.
      update public.evento_publicacao_falha f
         set motivo = left('erro_ao_publicar: ' || sqlerrm, 500), dados = coalesce(v_dados, f.dados)
       where f.id = v_aberta.id;
      v_ultima := 'erro_ao_publicar';
      continue;
    end;

    if v_id = 'sem_destino_ativo' then
      -- Sem destino nao e sucesso. A propria eventos_publicar grava a linha
      -- sem_destino, que eventos_republicar_sem_destino() retoma no dia do
      -- cadastro. A falha original fica ABERTA de proposito: fechar as duas
      -- contaria o mesmo problema duas vezes em evento_fila_saude.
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

revoke all on function public.design_os_fechada_tentar_publicar(text) from public, anon;
grant execute on function public.design_os_fechada_tentar_publicar(text) to authenticated, service_role;

comment on function public.design_os_fechada_tentar_publicar(text) is
  'E292: varre as falhas abertas de os.fechada e publica as que ja cumprem o contrato (arte, mockup, cores e vinculo do Champions). Devolve publicado / publicado_sem_destino / ainda_falta: <motivo> / ja_publicado / ciclo_superado / sem_falha_aberta.';

-- -----------------------------------------------------------------------------
-- 6. O gatilho de "chegou depois" tambem reage a mockup e cores, senao anexar
--    o mockup a uma O.S. ja aprovada nao republica nada.
-- -----------------------------------------------------------------------------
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
     and new.mockup_image_url is not distinct from old.mockup_image_url
     and new.art_colors is not distinct from old.art_colors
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
  after update of art_asset_id, art_file, art_file_data_url, mockup_image_url, art_colors,
                  champions_pedido_id, champions_item_id
  on public.service_orders
  for each row
  execute function public.tg_os_fechada_arte_chegou();

comment on trigger trg_os_fechada_arte_chegou on public.service_orders is
  'E292: arte, mockup, cores ou vinculo do Champions chegou depois do fechamento -> a falha aberta e reavaliada e o evento publica sozinho.';

-- -----------------------------------------------------------------------------
-- 7. Reparo: falha aberta cujo motivo agora existe com outro nome (a guarda
--    ficou mais exigente, entao `vinculo_champions_ausente` pode ser, na
--    verdade, `mockup_ausente`). So reescreve o motivo; nada e apagado.
-- -----------------------------------------------------------------------------
update public.evento_publicacao_falha f
   set motivo = public.design_os_fechada_falta(o)
  from public.service_orders o
 where f.tipo = 'os.fechada'
   and f.republicado_em is null
   and f.motivo in ('arte_ausente', 'mockup_ausente', 'cores_ausentes',
                    'vinculo_champions_ausente', 'vinculo_item_ausente')
   and f.chave_negocio = 'os:' || o.id::text || ':v' || coalesce(o.lock_version::text, '0')
   and public.design_os_fechada_falta(o) is not null
   and public.design_os_fechada_falta(o) <> f.motivo;