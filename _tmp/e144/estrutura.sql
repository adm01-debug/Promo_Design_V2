-- Estrutura minima fiel ao banco real, so o necessario para ensaiar o E144.
create role anon nologin;
create role authenticated nologin;
create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create type public.app_role as enum ('owner','admin','designer','member','viewer');
create table public.dam_collections (id uuid primary key default gen_random_uuid(), organization_id uuid not null, parent_id uuid, name text, archived_at timestamptz, archived_by uuid);
create table public.dam_collection_assets (collection_id uuid not null references public.dam_collections(id) on delete cascade, asset_id uuid not null, added_by uuid, created_at timestamptz not null default now(), primary key (collection_id, asset_id));
create table public.integration_technique_map (promo_technique text primary key, fg_technique_id text not null, updated_at timestamptz not null default now());
create table public.organizations (id uuid primary key default gen_random_uuid(), name text);
create table public.organization_members (id uuid primary key default gen_random_uuid(), organization_id uuid not null, user_id uuid not null, role public.app_role not null, invited_by uuid, created_at timestamptz not null default now(), unique(organization_id,user_id));
create table public.organization_invites (id uuid primary key default gen_random_uuid(), organization_id uuid not null, email text not null, role public.app_role not null default 'member', invited_by uuid, token text, expires_at timestamptz, created_at timestamptz not null default now(), accepted_at timestamptz);
-- o que a migration 20261229090000 ja deixou no banco
create table public.audit_alert_rules (id uuid primary key default gen_random_uuid(), organization_id uuid not null, name text, is_active boolean default true, archived_at timestamptz, archived_by uuid);
create table public.assets (id uuid primary key default gen_random_uuid(), organization_id uuid, name text, is_archived boolean default false);
create table public.service_orders (id uuid primary key default gen_random_uuid(), deleted_at timestamptz);
create table public.videos (id uuid primary key default gen_random_uuid(), deleted_at timestamptz);
create table public.mockup_drafts (id uuid primary key default gen_random_uuid(), name text, archived_at timestamptz, archived_by uuid);
create table public.approval_tokens (id uuid primary key default gen_random_uuid(), mockup_id uuid, status text default 'pending', expires_at timestamptz default now()+interval '7 days');
create table public.clients (id uuid primary key default gen_random_uuid(), name text, archived_at timestamptz, archived_by uuid);
create table public.brand_guidelines (id uuid primary key default gen_random_uuid(), client_id uuid);
create table public.brand_share_tokens (id uuid primary key default gen_random_uuid(), brand_guideline_id uuid, revoked_at timestamptz);
alter table public.organization_members enable row level security;
alter table public.organization_invites enable row level security;
alter table public.dam_collection_assets enable row level security;
alter table public.integration_technique_map enable row level security;
