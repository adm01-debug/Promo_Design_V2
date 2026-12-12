-- Migration: 20261212170000_cobertura_auditoria_tabelas_restantes
--
-- Causa: `docs/pendencias/_auditoria-implementacao-2026-11-28.md` (item 3.4) registra que a
-- trilha de auditoria cobria 8 tabelas, enquanto `docs/API.md` promete "all changes tracked
-- in audit_log". Apos a consolidacao em `record_audit_event` (20261212130000) a cobertura
-- chegou a 16 tabelas; 10 continuam fora, entre elas `character_profiles`, os mapas de
-- tecnica de integracao e as duas tabelas de token de compartilhamento.
--
-- `approval_tokens` e `brand_share_tokens` guardam a coluna `token`, que e o segredo de
-- acesso do link externo. O trigger generico copia o jsonb inteiro para `audit_log`, entao
-- `record_audit_event` passa a remover essa coluna antes de montar o diff e gravar. Sem isso
-- a unica alternativa seria manter as duas tabelas sem auditoria (estado atual) ou vazar o
-- segredo para dentro da trilha.
--
-- Ficam fora de proposito as tabelas que sao destino/saida da propria trilha ou filas:
-- `audit_log` (e particoes), `ai_usage_log`, `notifications`, `status_audit_log`,
-- `table_size_snapshots`, `maintenance_runs`, `os_webhook_queue`, `integration_queue`.

-- 1. Trigger generico com redacao de segredo (mesma logica anterior + guarda).
create or replace function public.record_audit_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
DECLARE
  v_old JSONB;
  v_new JSONB;
  v_org_id UUID;
  v_record_id UUID;
  v_changed_fields JSONB;
  v_src JSONB;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_old := to_jsonb(OLD);
    v_src := v_old;
  ELSIF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);
    v_src := v_new;
  ELSE
    v_new := to_jsonb(NEW);
    v_src := v_new;
  END IF;

  v_record_id := (v_src->>'id')::UUID;

  IF v_src ? 'organization_id' AND (v_src->>'organization_id') IS NOT NULL THEN
    v_org_id := (v_src->>'organization_id')::UUID;
  END IF;

  -- GUARD: segredo de acesso nunca entra na trilha de auditoria.
  IF TG_TABLE_NAME IN ('approval_tokens', 'brand_share_tokens') THEN
    IF v_old IS NOT NULL THEN v_old := v_old - 'token'; END IF;
    IF v_new IS NOT NULL THEN v_new := v_new - 'token'; END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    SELECT COALESCE(jsonb_object_agg(key, value), '{}'::jsonb)
      INTO v_changed_fields
      FROM jsonb_each(v_new)
     WHERE v_new -> key IS DISTINCT FROM v_old -> key;
  END IF;

  INSERT INTO public.audit_log (
    organization_id, user_id, table_name, record_id, action,
    old_values, new_values, changed_fields
  ) VALUES (
    v_org_id, auth.uid(), TG_TABLE_NAME, v_record_id, TG_OP,
    v_old, v_new, v_changed_fields
  );

  RETURN COALESCE(NEW, OLD);
END;
$function$;

-- 2. Cobertura das tabelas de negocio que ainda estavam fora da trilha.
do $trg$
declare
  v_tabela text;
begin
  foreach v_tabela in array array[
    'audit_alert_rules',
    'audit_saved_views',
    'character_profiles',
    'client_design_patterns',
    'dam_collection_assets',
    'dam_saved_searches',
    'integration_technique_map',
    'magic_up_prompts',
    'approval_tokens',
    'brand_share_tokens'
  ] loop
    if to_regclass(format('public.%I', v_tabela)) is null then
      raise exception 'tabela public.% nao existe', v_tabela;
    end if;

    if not exists (
      select 1 from pg_trigger
      where tgrelid = format('public.%I', v_tabela)::regclass
        and tgfoid = 'public.record_audit_event()'::regprocedure
        and not tgisinternal
    ) then
      execute format(
        'create trigger trg_audit_%s after insert or update or delete on public.%I
           for each row execute function public.record_audit_event()',
        v_tabela, v_tabela
      );
    end if;
  end loop;
end
$trg$;

-- 3. Verificacao: nenhuma tabela alvo pode ficar sem trigger.
do $verif$
declare
  v_faltando text;
begin
  select string_agg(t, ', ') into v_faltando
  from unnest(array[
    'audit_alert_rules','audit_saved_views','character_profiles','client_design_patterns',
    'dam_collection_assets','dam_saved_searches','integration_technique_map','magic_up_prompts',
    'approval_tokens','brand_share_tokens'
  ]) t
  where not exists (
    select 1 from pg_trigger
    where tgrelid = format('public.%I', t)::regclass
      and tgfoid = 'public.record_audit_event()'::regprocedure
      and not tgisinternal
  );

  if v_faltando is not null then
    raise exception 'cobertura de auditoria incompleta: %', v_faltando;
  end if;
end
$verif$;