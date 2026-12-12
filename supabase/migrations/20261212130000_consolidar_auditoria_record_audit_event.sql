-- Consolida a auditoria em uma unica funcao de trigger.
--
-- Motivo: em 20261203213000_record_audit_event.sql a auditoria passou a ter uma
-- implementacao unica (`record_audit_event()`), mas 8 triggers continuaram
-- apontando para as funcoes legadas: `audit_trigger_func()` em assets,
-- brand_guidelines, catalog_products, clients, organization_invites,
-- organizations e service_orders; e `write_audit_log()` em organization_members.
-- Medido em producao em 12/12/2026: o corpo das tres funcoes e identico (mesmo
-- SECURITY DEFINER, mesmo `search_path`, mesmas colunas gravadas em audit_log),
-- entao repontar a trigger nao altera nenhum registro de auditoria.
--
-- Escopo:
--   1. repontar as 8 triggers legadas para public.record_audit_event();
--   2. abortar se sobrar trigger apontando para funcao legada ou se a cobertura
--      de auditoria cair;
--   3. remover `write_audit_log()` e `audit_trigger_func()` — sem referencia em
--      policy, sem chamador no front nem nas edge functions, ACL somente
--      postgres e service_role.

DO $fix$
DECLARE
  r RECORD;
  v_clause TEXT;
  v_total INT := 0;
BEGIN
  FOR r IN
    SELECT c.relname AS tbl, t.tgname, pg_get_triggerdef(t.oid) AS def
      FROM pg_trigger t
      JOIN pg_class c ON c.oid = t.tgrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_proc p ON p.oid = t.tgfoid
     WHERE NOT t.tgisinternal
       AND n.nspname = 'public'
       AND p.proname IN ('write_audit_log', 'audit_trigger_func')
     ORDER BY c.relname
  LOOP
    IF r.def LIKE '% WHEN (%' THEN
      RAISE EXCEPTION 'trigger % em % tem clausula WHEN; repontar manualmente', r.tgname, r.tbl;
    END IF;

    -- De "CREATE TRIGGER <nome> AFTER INSERT OR UPDATE ON public.<tabela> ..."
    -- extrai apenas o trecho "AFTER INSERT OR UPDATE".
    v_clause := substring(r.def FROM '^CREATE TRIGGER \S+ (.+) ON public\.');
    IF v_clause IS NULL THEN
      RAISE EXCEPTION 'nao foi possivel interpretar a definicao de % em %: %', r.tgname, r.tbl, r.def;
    END IF;

    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', r.tgname, r.tbl);
    EXECUTE format(
      'CREATE TRIGGER %I %s ON public.%I FOR EACH ROW EXECUTE FUNCTION public.record_audit_event()',
      r.tgname, v_clause, r.tbl);
    v_total := v_total + 1;
  END LOOP;

  RAISE NOTICE 'triggers de auditoria repontadas para record_audit_event(): %', v_total;
END $fix$;

DO $verif$
DECLARE
  v_restantes INT;
  v_auditando INT;
BEGIN
  SELECT count(*) INTO v_restantes
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p ON p.oid = t.tgfoid
   WHERE NOT t.tgisinternal
     AND n.nspname = 'public'
     AND p.proname IN ('write_audit_log', 'audit_trigger_func');

  IF v_restantes > 0 THEN
    RAISE EXCEPTION '% trigger(s) ainda apontam para funcoes legadas de auditoria', v_restantes;
  END IF;

  SELECT count(*) INTO v_auditando
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p ON p.oid = t.tgfoid
   WHERE NOT t.tgisinternal
     AND n.nspname = 'public'
     AND p.proname = 'record_audit_event';

  IF v_auditando < 8 THEN
    RAISE EXCEPTION 'apenas % triggers auditando apos a consolidacao; esperado ao menos 8', v_auditando;
  END IF;
END $verif$;

DROP FUNCTION IF EXISTS public.audit_trigger_func();
DROP FUNCTION IF EXISTS public.write_audit_log();