-- =============================================================================
-- A falha de publicacao da O.S. deixa de depender de alguem lembrar dela.
--
-- POR QUE: a #477 (20270105110000) criou o caminho de volta, mas o mediu num
-- banco descartavel onde ela mesma era a ultima migration. Em producao o
-- resultado foi outro: depois do deploy (30/12 ~15:45 UTC),
-- `evento_publicacao_falha` continuou com as MESMAS 2 linhas abertas e
-- `outbox` continuou com 0. As duas falhas nunca vao ser retomadas pelos tres
-- buracos abaixo, e o aviso da O.S. ao Fast continua sem sair (E292).
--
-- MEDIDO em producao (fygxlswpkjtjpcefjfty, 30/12/2026):
--   * os:7c60a534-...:v3 -> OS-2026-00001, status `aberta`, lock_version 4,
--     sem arte. Falha de ciclo superado: a chave e de :v3 e a O.S. ja esta
--     em :v4. O reparo da #477 exigia a chave casar com o lock_version ATUAL,
--     entao nunca fechou nada. Era o unico reparo que existia e ele nao pega
--     justamente o caso que motivou o reparo.
--   * os:55961eb7-...:v4 -> OS-2026-00017, status `aprovada`, art_asset_id
--     valido, champions_pedido_id nulo. A arte foi ligada as 12:51, antes do
--     deploy do gatilho, e nenhuma O.S. foi atualizada depois dele
--     (`count(*) where updated_at > 18:00` = 0). Emulando os predicados da
--     funcao em SQL, todos dao verdadeiro: ela publicaria. Ninguem a chamou.
--     O motivo correto e `vinculo_champions_ausente`, nao `arte_ausente`.
--
-- O QUE ENTRA:
--   1. a retomada passa a ser DA FILA, nao da O.S.:
--      `design_os_fechada_tentar_publicar(p_chave text)` devolve para a fila
--      TODA falha aberta de O.S. cujo motivo ja deixou de faltar, lendo a O.S.
--      viva. Retoma uma chave (chamada pelo gatilho) ou todas (chamada pelo
--      reparo daqui). Cada chave e tratada sozinha: uma O.S. quebrada nao
--      impede as outras. A assinatura antiga (uuid) so cobria a chave atual;
--      e por isso que :v3 ficou para tras. Sobrecarga criada aqui; a uuid
--      continua valendo e repassa para a nova;
--   2. o gatilho deixa de exigir `status = 'aprovada'`: uma falha aberta pede
--      reavaliacao qualquer que seja o status, e que a propria funcao decida.
--      Antes, editar a arte de uma O.S. `aberta` com falha nao reavaliava nada;
--   3. o reparo passa a fechar so o que nunca mais pode ser retomado: falha de
--      chave de ciclo superado (a chave nao e a do lock_version atual) e falha
--      de O.S. que nao existe mais;
--   4. rodar o reparo aqui, na migration, e nao so no dia em que alguem chamar.
--
-- Nao inventa publicacao: reusa `design_os_fechada_dados` e `eventos_publicar`,
-- ou seja, a regra do contrato os.fechada@1 continua num lugar so. Sem destino
-- ativo, `eventos_publicar` grava `sem_destino` e volta 'sem_destino_ativo';
-- aqui ela vira `publicado_sem_destino` e a linha arte_ausente e fechada, para
-- nao contar duas vezes em evento_fila_saude. O dia do cadastro do destino e
-- que retoma as de sem dest: eventos_republicar_sem_destino.
--
-- Idempotente: create or replace, drop trigger if exists, e os reparos so
-- tocam linhas ainda abertas.
--
-- VOLTA: supabase/rollbacks/20270105170000_falha_de_os_volta_para_a_fila_volta.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Retomada a partir da chave de negocio (serve para qualquer ciclo).
-- -----------------------------------------------------------------------------
create or replace function public.design_os_fechada_tentar_publicar(p_chave text)
returns text
language plpgsql
security definer
set search_path = ''
as $fn$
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
       and f.motivo in ('arte_ausente', 'vinculo_champions_ausente', 'vinculo_item_ausente')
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
$fn$;

comment on function public.design_os_fechada_tentar_publicar(text) is
  'E292: devolve para a fila as falhas abertas de os.fechada cujo motivo ja deixou de faltar, lendo a O.S. viva. p_chave nulo = todas as falhas.';

-- A assinatura antiga (uuid) so olhava a chave ATUAL: e o que deixou a falha
-- de :v3 para tras. Ela continua existindo e passa a usar a retomada da fila.
create or replace function public.design_os_fechada_tentar_publicar(p_os_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_os    public.service_orders;
  v_chave text;
begin
  select * into v_os from public.service_orders where id = p_os_id;
  if not found then
    return 'os_inexistente';
  end if;
  v_chave := 'os:' || v_os.id::text || ':v' || coalesce(v_os.lock_version::text, '0');
  return public.design_os_fechada_tentar_publicar(v_chave);
end;
$fn$;

revoke all on function public.design_os_fechada_tentar_publicar(text) from public, anon;
grant execute on function public.design_os_fechada_tentar_publicar(text) to authenticated, service_role;
revoke all on function public.design_os_fechada_tentar_publicar(uuid) from public, anon;
grant execute on function public.design_os_fechada_tentar_publicar(uuid) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. O gatilho reavalia por chegar arte/vinculo, nao por status.
-- -----------------------------------------------------------------------------
create or replace function public.tg_os_fechada_arte_chegou()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  -- So quando algo que o contrato exige deixou de faltar.
  if new.art_asset_id is not distinct from old.art_asset_id
     and new.art_file is not distinct from old.art_file
     and new.art_file_data_url is not distinct from old.art_file_data_url
     and new.champions_pedido_id is not distinct from old.champions_pedido_id
     and new.champions_item_id is not distinct from old.champions_item_id then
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
$fn$;

revoke execute on function public.tg_os_fechada_arte_chegou() from public, anon, authenticated;
grant execute on function public.tg_os_fechada_arte_chegou() to service_role;

drop trigger if exists trg_os_fechada_arte_chegou on public.service_orders;
create trigger trg_os_fechada_arte_chegou
  after update of art_asset_id, art_file, art_file_data_url, champions_pedido_id, champions_item_id
  on public.service_orders
  for each row
  execute function public.tg_os_fechada_arte_chegou();

comment on trigger trg_os_fechada_arte_chegou on public.service_orders is
  'E292: arte ou vinculo do Champions chegou depois do fechamento -> a falha aberta e reavaliada e o evento publica sozinho.';

-- -----------------------------------------------------------------------------
-- 3. Reparo do que nunca mais pode ser retomado.
--    - falha de O.S. que nao existe mais;
--    - falha de ciclo superado: a O.S. ja esta em outro lock_version e os
--      dados daquela chave sao de outro ciclo (uma falha :v3 nunca sera
--      republicada quando a O.S. esta em :v4).
--    O que AINDA pode ser retomado fica aberto de proposito: e o item 4 que
--    tenta, e sem destino ativo ele vira `sem_destino` em vez de sumir.
-- -----------------------------------------------------------------------------
-- Fecha como ciclo superado APENAS a falha que a O.S. viva nunca mais vai
-- retomar: nenhuma chave daquela O.S. bate com o lock_version atual E a O.S.
-- nao tem mais nada faltando (arte e vinculo completos). Se ainda falta algo,
-- a falha fica aberta de proposito - o item 4 a reavalia e o gatilho a fecha
-- quando a arte ou o vinculo chegar.
update public.evento_publicacao_falha f
   set republicado_em = now()
 where f.tipo = 'os.fechada'
   and f.republicado_em is null
   and f.motivo <> 'sem_destino'
   and f.chave_negocio like 'os:%'
   and not exists (
     select 1
       from public.service_orders o
      where o.deleted_at is null
        and f.chave_negocio like 'os:' || o.id::text || ':%'
        and (
          'os:' || o.id::text || ':v' || coalesce(o.lock_version::text, '0') = f.chave_negocio
          or coalesce(nullif(o.art_file, ''), nullif(o.art_file_data_url, ''), nullif(o.art_asset_id::text, '')) is null
          or o.champions_pedido_id is null
          or o.champions_item_id is null
        )
   );

-- -----------------------------------------------------------------------------
-- 4. Retoma agora o que ja pode sair. Sem destino ativo vira sem_destino, e o
--    cadastro do destino e que fecha o ciclo - nao a espera.
-- -----------------------------------------------------------------------------
do $bloco$
declare
  v_res text;
begin
  begin
    v_res := public.design_os_fechada_tentar_publicar(null);
    raise notice 'E292 retomada: %', v_res;
  exception when others then
    -- O reparo nunca pode impedir a migration de aplicar.
    raise notice 'E292 retomada falhou: %', sqlerrm;
  end;
end;
$bloco$;
