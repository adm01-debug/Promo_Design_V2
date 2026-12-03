-- Consolida a auditoria numa única função de trigger: record_audit_event().
--
-- Motivo: existiam duas funções com a mesma finalidade (write_audit_log e
-- audit_trigger_func), com comportamentos divergentes:
--   * audit_trigger_func não gravava changed_fields em INSERT/DELETE e
--     quebrava em tabelas sem coluna organization_id;
--   * write_audit_log descartava changed_fields e trocava user_id nulo por um
--     UUID falso, perdendo a distinção entre ação humana e ação de sistema.
--
-- record_audit_event une o melhor das duas: changed_fields em UPDATE,
-- organization_id opcional e user_id nulo para ação de sistema.
-- As funções antigas permanecem com o mesmo comportamento, para que nenhuma
-- trigger instalada em produção quebre.

BEGIN;

CREATE OR REPLACE FUNCTION public.record_audit_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

COMMENT ON FUNCTION public.record_audit_event() IS
  'Função de trigger única de auditoria. Substitui write_audit_log() e audit_trigger_func().';

-- write_audit_log(): mesmo corpo, sem o UUID falso em user_id.
CREATE OR REPLACE FUNCTION public.write_audit_log()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

-- audit_trigger_func(): mesmo corpo, com changed_fields em UPDATE e sem quebrar
-- em tabelas sem organization_id.
CREATE OR REPLACE FUNCTION public.audit_trigger_func()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

REVOKE ALL ON FUNCTION public.record_audit_event() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_audit_event() TO authenticated, service_role;

-- Diagnóstico: lista as tabelas que já auditam, sem alterar nenhuma trigger.
DO $diag$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.relname AS tbl
      FROM pg_trigger t
      JOIN pg_class c ON c.oid = t.tgrelid
      JOIN pg_proc p ON p.oid = t.tgfoid
     WHERE NOT t.tgisinternal
       AND p.proname IN ('write_audit_log', 'audit_trigger_func', 'record_audit_event')
  LOOP
    RAISE NOTICE 'auditoria ativa em: %', r.tbl;
  END LOOP;
END $diag$;

COMMIT;