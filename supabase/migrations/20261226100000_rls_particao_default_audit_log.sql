-- Fecha a unica particao de audit_log que ficou sem a protecao das outras.
--
-- create_audit_log_partition() (20261214110000) garante, em toda particao que
-- ela cria, ENABLE + FORCE ROW LEVEL SECURITY, a policy
-- deny_direct_partition_access AS RESTRICTIVE e REVOKE INSERT/UPDATE/DELETE de
-- PUBLIC, anon e authenticated. A particao DEFAULT nao nasce pela funcao: vem
-- de `create table if not exists public.audit_log_default partition of
-- public.audit_log default` no bootstrap (20260712224516, linha 249), que nao
-- habilita RLS nem revoga nada. Como `grant select, insert on public.audit_log`
-- para authenticated vale para as particoes, a DEFAULT e a unica superficie de
-- escrita direta na trilha de auditoria que sobra — e a particao que recebe
-- linha sempre que nenhuma particao mensal cobre a data.

DO $mig$
BEGIN
  IF to_regclass('public.audit_log_default') IS NULL THEN
    RAISE NOTICE 'audit_log_default nao existe neste banco; nada a fazer';
    RETURN;
  END IF;

  EXECUTE 'ALTER TABLE public.audit_log_default ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE public.audit_log_default FORCE ROW LEVEL SECURITY';

  -- PERMISSIVE (default do Postgres) nao nega: recria sempre como RESTRICTIVE.
  EXECUTE 'DROP POLICY IF EXISTS deny_direct_partition_access ON public.audit_log_default';
  EXECUTE 'CREATE POLICY deny_direct_partition_access ON public.audit_log_default '
          'AS RESTRICTIVE FOR ALL TO PUBLIC USING (false) WITH CHECK (false)';

  EXECUTE 'REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.audit_log_default '
          'FROM PUBLIC, anon, authenticated';
END
$mig$;

-- Reprova a migration se qualquer particao de audit_log sobrar sem RLS forcado
-- ou com a negacao criada como PERMISSIVE.
DO $verif$
DECLARE
  v_ruim text;
BEGIN
  SELECT string_agg(c.relname, ', ') INTO v_ruim
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  JOIN pg_inherits i ON i.inhrelid = c.oid
  WHERE n.nspname = 'public'
    AND i.inhparent = 'public.audit_log'::regclass
    AND (
      NOT c.relrowsecurity
      OR NOT c.relforcerowsecurity
      OR NOT EXISTS (
        SELECT 1 FROM pg_policy p
        WHERE p.polrelid = c.oid
          AND p.polname = 'deny_direct_partition_access'
          AND NOT p.polpermissive
      )
    );
  IF v_ruim IS NOT NULL THEN
    RAISE EXCEPTION 'particoes de audit_log ainda sem protecao: %', v_ruim;
  END IF;
END
$verif$;
