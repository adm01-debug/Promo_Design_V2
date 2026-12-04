-- pgstattuple para bloat real (auditoria 2026-11-28, item P2).
--
-- Defeito: get_index_bloat_estimate "estimava" o bloat como 30% fixo
-- (pg_relation_size * 0.3) para TODO indice. O painel admin exibia esse
-- numero como medicao, entao um indice de 100 MB sempre aparecia com 30 MB de
-- bloat e 30%, independente do estado real. Nenhum diagnostico era possivel:
-- so o tamanho absoluto era verdade.
--
-- Correcao: com a extensao pgstattuple disponivel, a funcao mede o bloat de
-- verdade. As colunas usadas foram conferidas no Postgres 16:
--   * btree  -> pgstatindex(): deleted_pages + empty_pages * block_size.
--               Paginas vazias/deletadas sao o que o REINDEX recupera.
--   * gin    -> pgstatginindex() so expoe pending_pages/pending_tuples, nao
--               mede folga; cai para pgstattuple() do indice.
--   * gist   -> pgstatgistindex() nao existe; usa pgstattuple().
--   * outros -> pgstattuple() do indice.
-- pgstattuple(regclass) devolve dead_tuple_len + free_space, que para um
-- indice equivale aos bytes nao utilizados.
--
-- Sem a extensao, ou se a medicao falhar, a funcao devolve NULL em vez do
-- numero inventado, e is_estimated diz ao painel qual dos casos e.

create extension if not exists pgstattuple with schema extensions;

-- A assinatura ganha a coluna is_estimated, e CREATE OR REPLACE nao muda o
-- tipo de retorno: sem o DROP o apply em producao falha com 42P13. O revoke
-- logo depois garante que a janela entre drop e create nao deixe a funcao
-- com o default de PUBLIC.
drop function if exists public.get_index_bloat_estimate(bigint, integer);

create function public.get_index_bloat_estimate(
  _min_bytes bigint default 1048576,
  _limit int default 30
)
returns table(
  schema_name text,
  table_name text,
  index_name text,
  index_size_bytes bigint,
  index_size_pretty text,
  estimated_bloat_bytes bigint,
  estimated_bloat_pct numeric,
  index_scans bigint,
  is_unique boolean,
  is_primary boolean,
  severity text,
  is_estimated boolean
)
language plpgsql
-- volatile: mede o estado fisico do momento (pgstatindex/pgstattuple leem o
-- disco), entao nao pode ser cacheada como stable.
volatile
security definer
set search_path = public, pg_catalog, extensions
as $$
declare
  _tem_pgstattuple boolean;
  _bloco numeric;
begin
  if not (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'owner')) then
    raise exception 'unauthorized';
  end if;

  select exists (select 1 from pg_extension where extname = 'pgstattuple')
    into _tem_pgstattuple;
  _bloco := current_setting('block_size')::numeric;

  -- PL/pgSQL planeja o corpo inteiro de uma vez, entao um case "se a extensao
  -- nao existe nao chame" nao protege: extensions.pgstatindex(oid) falharia no
  -- parse. Cada caminho precisa ser um comando proprio, montado aqui.
  create temp table _bloat on commit drop as
  select
    n.nspname::text as schema_name,
    c.relname::text as table_name,
    i.relname::text as index_name,
    i.oid as index_oid,
    am.amname as index_method,
    pg_relation_size(i.oid) as index_size_bytes,
    s.idx_scan as index_scans,
    ix.indisunique as is_unique,
    ix.indisprimary as is_primary,
    null::bigint as dead_bytes
  from pg_index ix
  join pg_class c on c.oid = ix.indrelid
  join pg_class i on i.oid = ix.indexrelid
  join pg_namespace n on n.oid = c.relnamespace
  join pg_am am on am.oid = i.relam
  left join pg_stat_user_indexes s on s.indexrelid = ix.indexrelid
  where n.nspname in ('public', 'auth')
    -- Indice particionado (relkind 'I') e so o no pai: nao tem storage proprio,
    -- pgstatindex nele falha com "is not a btree index". As folhas aparecem
    -- sozinhas porque sao membros com relkind 'i' e nome proprio.
    and i.relkind = 'i'
    and pg_relation_size(i.oid) >= _min_bytes;

  if _tem_pgstattuple then
    -- empty_pages e deleted_pages ficam em 0 na pratica: o espaco vira
    -- pagina meia-cheia nos splits e nunca entra nessas colunas (teste com
    -- 200k linhas e 117 paginas perdidas devolveu zero nas duas). O que
    -- sobra de fato e o tamanho do indice menos as folhas vivas - inclui
    -- internas, meta e paginas totalmente vazias.
    update _bloat b
    set dead_bytes = greatest(
      0,
      b.index_size_bytes
        - (extensions.pgstatindex(b.index_oid)).leaf_pages * _bloco
    )::bigint
    where b.index_method = 'btree';

    -- GIN nao e suportado por pgstattuple ("not supported"); pgstatginindex
    -- devolve so paginas/tuplas pendentes e nao mede folga. O tamanho das
    -- paginas pendentes e o unico bloat fisico legivel aqui.
    update _bloat b
    set dead_bytes = (extensions.pgstatginindex(b.index_oid)).pending_pages * _bloco
    where b.index_method = 'gin';

    -- gist/spgist/hash: pgstattuple mede dead_tuple_len + free_space. brin nao
    -- e suportado ("not supported") e nao tem bloat por tupla; fica em null e
    -- is_estimated diz ao painel que aquele indice nao foi medido.
    update _bloat b
    set dead_bytes = (
      (extensions.pgstattuple(b.index_oid)).dead_tuple_len
        + (extensions.pgstattuple(b.index_oid)).free_space
    )::bigint
    where b.index_method in ('gist', 'spgist', 'hash');
  end if;

  return query
  select
    b.schema_name,
    b.table_name,
    b.index_name,
    b.index_size_bytes,
    pg_size_pretty(b.index_size_bytes),
    b.dead_bytes,
    case
      when b.dead_bytes is null or b.index_size_bytes = 0 then null::numeric
      else round(b.dead_bytes / b.index_size_bytes::numeric * 100, 1)
    end,
    coalesce(b.index_scans, 0),
    b.is_unique,
    b.is_primary,
    case
      when b.dead_bytes is null then 'unknown'
      -- Indice de 1-2 paginas nunca preenche a primeira folha, entao a sobra
      -- vira "50% de bloat" sem significar nada. Abaixo de 1 MB o percentual
      -- nao decide severidade: o ganho de um rebuild nao paga o lock.
      when b.index_size_bytes < 1048576 then 'ok'
      when b.dead_bytes > b.index_size_bytes * 0.30 then 'critical'
      when b.index_size_bytes > 52428800 and coalesce(b.index_scans, 0) < 10 then 'warning'
      else 'ok'
    end,
    b.dead_bytes is null
  from _bloat b
  order by b.index_size_bytes desc
  limit _limit;
end;
$$;

revoke execute on function public.get_index_bloat_estimate(bigint, integer) from public;
revoke execute on function public.get_index_bloat_estimate(bigint, integer) from anon;
grant execute on function public.get_index_bloat_estimate(bigint, integer)
  to authenticated, service_role;

-- is_estimated e o que permite ao painel distinguir medicao real de "nao
-- medido". Se a funcao for recriada sem ela, o painel voltaria a exibir numero
-- inventado, entao o apply aborta.
do $verif$
declare
  _retorno text;
begin
  if has_function_privilege('anon', 'public.get_index_bloat_estimate(bigint, integer)', 'EXECUTE') then
    raise exception 'get_index_bloat_estimate ainda executavel por anon';
  end if;

  select pg_get_function_result(p.oid) into _retorno
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname = 'get_index_bloat_estimate'
    and pg_get_function_identity_arguments(p.oid) = '_min_bytes bigint, _limit integer';

  if _retorno is null then
    raise exception 'get_index_bloat_estimate(bigint, integer) nao existe';
  end if;
  if _retorno not like '%is_estimated boolean%' then
    raise exception 'get_index_bloat_estimate perdeu a coluna is_estimated: %', _retorno;
  end if;
end
$verif$;