-- VOLTA de 20261231230000_os_fechada_publica_de_verdade.sql
--
-- Devolve `design_os_fechada_dados`, `tg_os_fechada_publicar` e os grants
-- exatamente como estao na 20261231120000 (o gatilho volta a registrar falha em
-- vez de publicar). Nao mexe no barramento nem na `outbox`: os eventos que ja
-- sairam ficam.
--
-- Aplicar: psql "$SUPABASE_DB_URL" -f supabase/migrations/volta/20261231230000_os_fechada_publica_de_verdade.sql
-- Depois:  reaplique a 20261231230000 para voltar ao estado atual.

begin;

-- Copiado literalmente de 20261231120000_os_fechada_no_barramento.sql, linhas 41 a 133
-- (design_os_fechada_dados + tg_os_fechada_publicar + revoke).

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


commit;
