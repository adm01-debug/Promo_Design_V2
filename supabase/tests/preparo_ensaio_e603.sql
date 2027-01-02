-- Estrutura minima (so tabelas/colunas/funcoes da origem) para o ensaio da E603
-- rodar em banco descartavel (pg-descartavel, postgres:17 puro). Nao e migration:
-- serve apenas ao ensaio local. Nenhum destes objetos vai para producao.
--
-- A tabela `organizations` e criada SEM `arquivado_em`, exatamente como a main:
-- a coluna nao existe (20260421115646 + types.ts). Foi o que fez a primeira
-- versao da migration E603 cair em runtime com "column o.arquivado_em does not exist".
create schema if not exists auth;

do $roles$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $roles$;

do $enum$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('owner','admin','designer','approver','viewer');
  end if;
end $enum$;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  audit_retention_days int not null default 30,
  notifications_retention_days int not null default 30,
  status_audit_retention_days int not null default 30,
  ai_monthly_quota int,
  mfa_required_roles public.app_role[] not null default '{}'::public.app_role[]
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null,
  role public.app_role not null default 'viewer',
  invited_by uuid,
  created_at timestamptz not null default now(),
  arquivado_em timestamptz,
  arquivado_por uuid
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  file_path text not null
);

create table if not exists public.service_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  organization_id uuid,
  os_number text not null,
  date date not null default current_date,
  delivery_date date,
  client_name text,
  client_company text,
  product_name text,
  product_sku text,
  technique text,
  area_name text,
  quantity integer,
  art_colors text,
  observations text,
  status text not null default 'aberta'
    check (status in ('aberta','aprovada','em_producao','pronta','entregue','concluida','cancelada')),
  execucao text check (execucao in ('interna','externa')),
  art_file text,
  art_file_data_url text,
  mockup_image_url text,
  art_asset_id uuid references public.assets(id) on delete set null,
  eh_teste boolean not null default false,
  lock_version int not null default 1,
  deleted_at timestamptz,
  champions_pedido_id uuid,
  champions_item_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_orders_item_com_pedido_check
    check ((champions_pedido_id is null) = (champions_item_id is null))
);

create unique index if not exists uq_service_orders_user_os_number
  on public.service_orders (user_id, os_number);
create unique index if not exists uq_service_orders_item_do_pedido
  on public.service_orders (champions_item_id)
  where champions_item_id is not null and deleted_at is null and status <> 'cancelada';

-- Barramento (kit 0.23.0): so o que a E603 usa.
create table if not exists public.evento_destinos (
  nome text primary key,
  url text not null,
  tipos text[] not null,
  segredo_env text,
  nome_chave text,
  ativo boolean not null default true,
  max_tentativas int not null default 5,
  criado_em timestamptz not null default now()
);

create table if not exists public.outbox (
  evento_id uuid primary key default gen_random_uuid(),
  tipo text not null,
  versao int not null default 1,
  origem text,
  ocorrido_em timestamptz not null default now(),
  dados jsonb not null default '{}'::jsonb,
  ids jsonb not null default '{}'::jsonb,
  chave_unica text
);
create unique index if not exists uq_outbox_tipo_chave
  on public.outbox (tipo, chave_unica) where chave_unica is not null;

create table if not exists public.outbox_entregas (
  evento_id uuid not null references public.outbox(evento_id) on delete cascade,
  destino text not null references public.evento_destinos(nome),
  primary key (evento_id, destino)
);

create table if not exists public.evento_publicacao_falha (
  id bigserial primary key,
  evento_id uuid,
  tipo text not null,
  chave_negocio text,
  origem text,
  motivo text not null,
  criado_em timestamptz not null default now(),
  versao int,
  dados jsonb,
  ids jsonb,
  republicado_em timestamptz
);

create table if not exists public.evento_inbox (
  evento_id uuid primary key,
  tipo text not null,
  origem text,
  ocorrido_em timestamptz,
  ids jsonb not null default '{}'::jsonb,
  dados jsonb not null default '{}'::jsonb,
  recebido_em timestamptz not null default now(),
  processado_em timestamptz,
  motivo text
);

create table if not exists public.evento_inbox_erros (
  evento_id uuid primary key references public.evento_inbox(evento_id) on delete cascade,
  tipo text not null,
  erro text not null,
  tentativas int not null default 1,
  primeiro_em timestamptz not null default now(),
  ultimo_em timestamptz not null default now(),
  resolvido_em timestamptz
);

-- Chave do dono: so o servidor (service_role) preenche champions_pedido_id/item_id.
-- engine: security definer, checa o papel corrente como no 20261230110000.
create or replace function public.chave_do_dono_so_o_servidor()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_user not in ('service_role', 'postgres', 'supabase_admin') then
    if tg_nargs > 0 and tg_argv[0] = 'champions_pedido_id'
       and (to_jsonb(new) -> 'champions_pedido_id') is distinct from (to_jsonb(old) -> 'champions_pedido_id') then
      raise exception 'chave do dono champions_pedido_id so o servidor grava' using errcode = '42501';
    end if;
    if tg_nargs > 0 and tg_argv[0] = 'champions_item_id'
       and (to_jsonb(new) -> 'champions_item_id') is distinct from (to_jsonb(old) -> 'champions_item_id') then
      raise exception 'chave do dono champions_item_id so o servidor grava' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger chave_do_dono_pedido before insert or update on public.service_orders
  for each row execute function public.chave_do_dono_so_o_servidor('champions_pedido_id');
create trigger chave_do_dono_item before insert or update on public.service_orders
  for each row execute function public.chave_do_dono_so_o_servidor('champions_item_id');

-- Eventos do kit (assinaturas identicas as da main).
-- eventos_publicar: corpo literal da main (20261226220000 l.253-312).
create or replace function public.eventos_publicar(
  p_tipo text,
  p_origem text,
  p_dados jsonb default '{}'::jsonb,
  p_ids jsonb default '{}'::jsonb,
  p_chave_unica text default null,
  p_versao int default 1
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id text;
  v_chave text := nullif(btrim(coalesce(p_chave_unica, '')), '');
begin
  -- Sem chave de negócio não há idempotência: publicar assim é o caminho do
  -- pagamento em dobro. Recusar é mais barato que descobrir depois.
  if v_chave is null then
    raise exception 'chave_negocio_obrigatoria: %', p_tipo using errcode = '22023';
  end if;
  if p_versao is null or p_versao < 1 then
    raise exception 'versao_invalida: % v%', p_tipo, p_versao using errcode = '22023';
  end if;

  -- Sem destino ativo que assine o tipo não há o que entregar: registrar a
  -- tentativa e sair SEM gravar na outbox (era aqui que o evento se perdia em
  -- silêncio). Devolve 'sem_destino_ativo'; o motivo fica em
  -- evento_publicacao_falha e aparece na coluna `sem_destino` de evento_fila_saude
  -- e como linha `motivo = 'sem_destino'` da mesma view.
  if not exists (
    select 1 from public.evento_destinos d
     where d.ativo and (p_tipo = any (d.tipos) or '*' = any (d.tipos))
  ) then
    insert into public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo, versao, dados, ids)
    values (p_tipo, v_chave, p_origem, 'sem_destino', p_versao,
            coalesce(p_dados, '{}'::jsonb), coalesce(p_ids, '{}'::jsonb));
    raise warning 'sem_destino_ativo: %', p_tipo;
    return 'sem_destino_ativo';
  end if;

  insert into public.outbox (tipo, versao, origem, dados, ids, chave_unica)
  values (p_tipo, p_versao, p_origem, coalesce(p_dados, '{}'::jsonb), coalesce(p_ids, '{}'::jsonb), v_chave)
  on conflict (tipo, chave_unica) where chave_unica is not null do nothing
  returning evento_id::text into v_id;

  if v_id is null then
    select o.evento_id::text into v_id from public.outbox o
      where o.tipo = p_tipo and o.chave_unica = v_chave;
    return v_id;                                       -- já publicado: nada novo a entregar
  end if;

  insert into public.outbox_entregas (evento_id, destino)
  select v_id::uuid, d.nome
    from public.evento_destinos d
   where d.ativo and (p_tipo = any (d.tipos) or '*' = any (d.tipos));
  return v_id;
end;
$$;

create or replace function public.evento_inbox_processar(p_evento_id uuid, p_processar text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  i     public.evento_inbox%rowtype;
  v_fn  text := coalesce(
           nullif(btrim(coalesce(p_processar, '')), ''),
           case when to_regprocedure('public.eventos_tratador_do_sistema(uuid)') is not null
                then 'public.eventos_tratador_do_sistema' else 'public.tarefas_processar_evento' end);
  v_ret jsonb;
begin
  select * into i from public.evento_inbox where evento_id = p_evento_id;
  if not found or i.processado_em is not null then return null; end if;
  if to_regprocedure(v_fn || case when v_fn = 'public.tarefas_processar_evento'
                                  then '(uuid,text,text,jsonb)' else '(uuid)' end) is null then
    update public.evento_inbox set motivo = 'sem_tratador'
     where evento_id = p_evento_id and motivo is distinct from 'sem_tratador';
    return null;
  end if;
  begin
    if v_fn = 'public.tarefas_processar_evento' then
      v_ret := public.tarefas_processar_evento(p_evento_id, i.tipo, i.origem, coalesce(i.ids, '{}'::jsonb) || coalesce(i.dados, '{}'::jsonb));
    else
      execute format('select to_jsonb(%s($1))', v_fn) into v_ret using p_evento_id;
    end if;
  exception when others then
    insert into public.evento_inbox_erros (evento_id, tipo, erro)
    values (i.evento_id, i.tipo, left(SQLERRM, 2000))
    on conflict (evento_id) do update
      set erro = excluded.erro, tentativas = public.evento_inbox_erros.tentativas + 1,
          ultimo_em = now(), resolvido_em = null;
    update public.evento_inbox set motivo = null where evento_id = p_evento_id and motivo is not null;
    return null;
  end;
  update public.evento_inbox_erros set resolvido_em = now()
   where evento_id = p_evento_id and resolvido_em is null;
  if jsonb_typeof(v_ret) = 'object' and v_ret->>'sem_tratador' = 'true' then
    update public.evento_inbox set motivo = 'sem_tratador'
     where evento_id = p_evento_id and motivo is distinct from 'sem_tratador';
    return v_ret;
  end if;
  update public.evento_inbox set processado_em = now(), motivo = null where evento_id = p_evento_id;
  return v_ret;
end;
$$;

-- =============================================================================
-- Daqui para baixo NAO ha copia de funcao: as colunas que o payload le e as
-- funcoes do caminho (integration_os_payload, design_os_fechada_falta,
-- design_os_fechada_tentar_publicar, tg_os_fechada_arte_chegou...) vem das
-- proprias migrations da main, aplicadas na ordem do caminho. Copia local
-- divergia da main e o ensaio passava sem provar nada (E603, devolucao 4:
-- o caminho estava quebrado e o ensaio nao via).
--
-- O QUE FALTAVA NO PREPARO E O QUE ISTO CONSERTA
--   1. `service_orders.client_email`, `client_phone`, `product_material`,
--      `product_colors`, `area_width/height/shape`, `art_dpi` e `cnpj` nao
--      existiam -> `integration_os_payload` nao compilava.
--   2. `auth.users` e `auth.uid()` nao existiam -> `integration_os_payload`
--      (owner_email) e o mapa editavel de tecnicas nao compilavam.
--   3. `extensions.unaccent` nao existia -> `integration_norm_technique` nao
--      compilava e sem tecnica o gatilho de enfileiramento derrubava todo update.
--
-- O QUE E DE PROPOSITO DIFERENTE DA PRODUCAO
--   * `trg_os_integration_enqueue` (fila do Fast Gravacoes) nao roda aqui: a
--     E603 prova a caixa de saida de eventos (`outbox`), nao a fila do ERP.
--   * `pgcrypto` e criado em `public` em vez de `extensions` (o Postgres puro
--     nao tem o schema `extensions` montado no search_path do banco).
-- =============================================================================
create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pgcrypto with schema public;

create table if not exists auth.users (
  id uuid primary key,
  email text unique,
  created_at timestamptz not null default now()
);

create or replace function auth.uid()
returns uuid
language sql
stable
as $$ select null::uuid $$;

-- Colunas da O.S. que a main tem e o preparo nao tinha (so os nomes/tipos; a
-- regra de cada uma vive na migration do projeto).
alter table public.service_orders
  add column if not exists client_email text,
  add column if not exists client_phone text,
  add column if not exists product_material text,
  add column if not exists product_colors text,
  add column if not exists area_width numeric,
  add column if not exists area_height numeric,
  add column if not exists area_shape text,
  add column if not exists art_dpi integer,
  add column if not exists cnpj text;
