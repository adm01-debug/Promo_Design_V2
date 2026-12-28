-- =============================================================================
-- Chaves mestras do ecossistema (E039): o Design entra na amarração.
--
-- Substitui o que hoje amarra os sistemas: o id do Bitrix24, que vai ser
-- desligado. Cada sistema declara qual tabela sua é qual entidade do
-- ecossistema; a coluna da chave aponta para o sistema-dono do dado (regra 11
-- das regras dos agentes: produtos = Promo Gifts, clientes/fornecedores/
-- transportadoras = Singu, colaboradores = DP V3).
--
-- Este é o modelo de `supabase/promo-tarefas/modelo_chaves_mestras.sql` (o
-- mesmo kit já publicado na main pelo barramento de eventos), adotado aqui com
-- as tabelas deste repo declaradas em `chave_mestra_alvo`.
--
-- Nada aqui apaga ou altera dado existente: só adiciona coluna nula, índice,
-- comentário e o relatório do rombo (`vw_chaves_sem_dono`). Preencher a chave
-- é migração de dado, feita depois, com o sistema-dono.
-- =============================================================================

create table if not exists public.chave_mestra_registro (
  entidade    text primary key,
  coluna      text        not null,
  tipo        text        not null,
  dono        text        not null,
  comentario  text        not null,
  criado_em   timestamptz not null default now()
);

comment on table public.chave_mestra_registro is
  'Catálogo das chaves do dono (E039). Uma linha por entidade do ecossistema: qual coluna leva a chave, de que tipo e de qual sistema-dono.';

insert into public.chave_mestra_registro (entidade, coluna, tipo, dono, comentario) values
  ('empresa',        'singu_empresa_id',        'uuid', 'Singu', 'Chave do dono: id da empresa no Singu (cadastro mestre de empresas).'),
  ('contato',        'singu_contato_id',        'uuid', 'Singu', 'Chave do dono: id do contato no Singu.'),
  ('fornecedor',     'singu_fornecedor_id',     'uuid', 'Singu', 'Chave do dono: id do fornecedor no Singu.'),
  ('transportadora', 'singu_transportadora_id', 'uuid', 'Singu', 'Chave do dono: id da transportadora no Singu.'),
  ('cliente',        'cnpj',                    'text', 'Singu', 'Chave do dono: CNPJ alfanumérico de 14 posições (IN RFB 2.229/2024). NUNCA apagar os nao-digitos ao gravar: a letra faz parte da chave.'),
  ('produto',        'gifts_produto_id',        'uuid', 'Gifts', 'Chave do dono: id do produto no Gifts (catálogo mestre).'),
  ('variante',       'gifts_variante_id',       'uuid', 'Gifts', 'Chave do dono: id da variante no Gifts.'),
  ('tecnica',        'gifts_tecnica_id',        'uuid', 'Gifts', 'Chave do dono: id da técnica de personalização no Gifts.'),
  ('colaborador',    'dp_colaborador_id',       'uuid', 'DP V3', 'Chave do dono: id do colaborador no Departamento Pessoal V3. Identidade de pessoa em todos os sistemas.')
on conflict (entidade) do update
  set coluna = excluded.coluna,
      tipo = excluded.tipo,
      dono = excluded.dono,
      comentario = excluded.comentario;

create table if not exists public.chave_mestra_alvo (
  tabela     text primary key,
  entidade   text        not null references public.chave_mestra_registro (entidade),
  criado_em  timestamptz not null default now(),
  constraint chave_mestra_alvo_tabela_qualificada check (tabela ~ '^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$')
);

create index if not exists chave_mestra_alvo_entidade_idx on public.chave_mestra_alvo (entidade);

comment on table public.chave_mestra_alvo is
  'Declaração deste sistema (E039): qual tabela local é qual entidade do ecossistema. Só esta tabela muda de repo para repo.';

-- Cria coluna + índice + comentário de cada alvo declarado. Idempotente.
create or replace function public.chaves_mestras_aplicar()
returns table (tabela text, coluna text, acao text)
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  alvo record;
  indice text;
  existe boolean;
begin
  for alvo in
    select a.tabela, r.coluna, r.tipo, r.comentario
      from public.chave_mestra_alvo a
      join public.chave_mestra_registro r on r.entidade = a.entidade
     order by a.tabela
  loop
    if to_regclass(alvo.tabela) is null then
      return query select alvo.tabela, alvo.coluna, 'tabela_inexistente'::text;
      continue;
    end if;

    select exists (
      select 1 from pg_attribute
       where attrelid = to_regclass(alvo.tabela)
         and attname = alvo.coluna
         and attnum > 0
         and not attisdropped
    ) into existe;

    if existe then
      return query select alvo.tabela, alvo.coluna, 'ja_existia'::text;
    else
      execute format('alter table %s add column %I %s', alvo.tabela, alvo.coluna, alvo.tipo);
      return query select alvo.tabela, alvo.coluna, 'coluna_criada'::text;
    end if;

    indice := format('ix_%s_%s', replace(alvo.tabela, '.', '_'), alvo.coluna);
    execute format('create index if not exists %I on %s (%I)', indice, alvo.tabela, alvo.coluna);
    execute format('comment on column %s.%I is %L', alvo.tabela, alvo.coluna, alvo.comentario);
  end loop;
end;
$$;

comment on function public.chaves_mestras_aplicar() is
  'E039: para cada alvo declarado em chave_mestra_alvo, garante coluna da chave do dono, índice e comentário. Não altera dado.';

-- Quantos registros de cada tabela declarada estão sem a chave do dono.
create or replace function public.chaves_sem_dono()
returns table (tabela text, entidade text, coluna text, dono text, sem_chave bigint, total bigint)
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  alvo record;
  faltam bigint;
  tudo bigint;
begin
  for alvo in
    select a.tabela, a.entidade, r.coluna, r.dono
      from public.chave_mestra_alvo a
      join public.chave_mestra_registro r on r.entidade = a.entidade
     order by a.tabela
  loop
    if to_regclass(alvo.tabela) is null then
      continue;
    end if;
    if not exists (
      select 1 from pg_attribute
       where attrelid = to_regclass(alvo.tabela)
         and attname = alvo.coluna
         and attnum > 0
         and not attisdropped
    ) then
      continue;
    end if;
    execute format('select count(*) filter (where %I is null), count(*) from %s', alvo.coluna, alvo.tabela)
       into faltam, tudo;
    return query select alvo.tabela, alvo.entidade, alvo.coluna, alvo.dono, faltam, tudo;
  end loop;
end;
$$;

comment on function public.chaves_sem_dono() is
  'E039: uma linha por tabela declarada, com quantos registros estão sem a chave do dono.';

create or replace view public.vw_chaves_sem_dono as
  select tabela, entidade, coluna, dono, sem_chave, total,
         case when total = 0 then 0::numeric
              else round(100.0 * sem_chave / total, 2)
         end as pct_sem_chave
    from public.chaves_sem_dono();

comment on view public.vw_chaves_sem_dono is
  'E039: relatório do rombo de chaves — por tabela declarada, quantos registros não têm a chave do dono.';

-- -----------------------------------------------------------------------------
-- Os alvos DESTE sistema. Cliente -> Singu; produto/variante/técnica -> Gifts;
-- contato -> Singu; colaborador -> DP V3.
--
-- `clients` guarda `document` (texto livre, sem normalização). A chave do dono
-- para cliente é `cnpj` em texto de 14 posições porque a coluna do dono é
-- comparada com o Singu: manter `document` como está e ter a chave ao lado
-- evita perder o que já foi digitado.
-- -----------------------------------------------------------------------------
insert into public.chave_mestra_alvo (tabela, entidade) values
  ('public.clients',           'cliente'),
  ('public.client_contacts',   'contato'),
  ('public.catalog_products',  'produto'),
  ('public.service_orders',    'cliente')
on conflict (tabela) do update set entidade = excluded.entidade;

-- GRANT + RLS + policy: mesmo modelo do kit de eventos — catálogo e relatório
-- são de service_role (edges e gatilhos). O app não lê nem escreve aqui.
alter table public.chave_mestra_registro enable row level security;
alter table public.chave_mestra_alvo     enable row level security;
revoke all on public.chave_mestra_registro, public.chave_mestra_alvo from anon, authenticated;
grant all on public.chave_mestra_registro, public.chave_mestra_alvo to service_role;
revoke all on function public.chaves_mestras_aplicar() from public, anon, authenticated;
grant execute on function public.chaves_mestras_aplicar() to service_role;
revoke all on function public.chaves_sem_dono() from public, anon, authenticated;
grant execute on function public.chaves_sem_dono() to service_role;
revoke all on public.vw_chaves_sem_dono from anon, authenticated;
grant select on public.vw_chaves_sem_dono to service_role;