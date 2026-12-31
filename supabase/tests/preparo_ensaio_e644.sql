-- Estrutura minima (so tabelas/funcao da origem) para o ensaio da E644 rodar em banco
-- descartavel. Nao e migration: serve apenas ao ensaio local.
create schema if not exists auth;
-- auth.users.email no Supabase e varchar: o ensaio so vale se provar o cast.
create table if not exists auth.users (id uuid primary key default gen_random_uuid(), email varchar(255));
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text not null unique,
  created_by uuid, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.mockup_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  product_name text, product_sku text, thumbnail_url text, editor_state jsonb,
  archived_at timestamptz, archived_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.approval_tokens (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  mockup_id uuid not null references public.mockup_drafts(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  client_name text,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','expired')),
  decision_note text,
  expires_at timestamptz not null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.integration_queue (
  event_id uuid primary key default gen_random_uuid(),
  entity text not null check (entity in ('service_order','design')),
  entity_id uuid not null,
  event text not null,
  destination text not null check (destination in ('champions','fast_gravacoes','supply')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending'
    check (status in ('pending','delivered','failed','dead','skipped')),
  attempts int not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  delivered_at timestamptz
);
create unique index if not exists uq_integration_queue_entity_event_dest
  on public.integration_queue (entity, entity_id, event, destination);
create or replace function public.integration_enqueue(
  _entity text, _entity_id uuid, _event text, _destination text, _payload jsonb
) returns void language plpgsql security definer set search_path = 'public' as $$
begin
  insert into public.integration_queue (entity, entity_id, event, destination, payload)
  values (_entity, _entity_id, _event, _destination, _payload)
  on conflict (entity, entity_id, event, destination) do update set
    payload = excluded.payload, status = 'pending', attempts = 0, last_error = null,
    next_attempt_at = now(), delivered_at = null;
end;
$$;

-- O Supabase tem gatilho BEFORE DELETE que arquiva o rascunho em vez de apaga-lo.
-- Sem ele o ensaio nunca veria a linha do token sem rascunho correspondente.
create or replace function auth.arquivar_rascunho_no_lugar_de_excluir()
returns trigger language plpgsql as $$
begin
  update public.mockup_drafts set archived_at = now() where id = old.id and archived_at is null;
  return null;
end $$;
drop trigger if exists trg_arquivar_rascunho on public.mockup_drafts;
create trigger trg_arquivar_rascunho before delete on public.mockup_drafts
  for each row execute function auth.arquivar_rascunho_no_lugar_de_excluir();
