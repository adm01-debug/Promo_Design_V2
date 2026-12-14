-- A migration 20261124170000 remendou as particoes de audit_log criando
-- `deny_direct_partition_access` SEM `AS RESTRICTIVE`. O default do Postgres e
-- PERMISSIVE, entao a "negacao" nasceu como policy permissiva com USING (false):
-- ela nao nega nada, apenas nao concede nada. A versao original (20260712235229)
-- criava corretamente como RESTRICTIVE.
--
-- Medido em 2026-12-14 no projeto fygxlswpkjtjpcefjfty:
--   RESTRICTIVE (corretas): audit_log_default, y2026m06, y2026m07, y2026m08,
--                           y2026m09, y2026m10, y2026m11
--   PERMISSIVE (erradas):   audit_log_y2026m12, audit_log_y2027m01, audit_log_y2027m02
--
-- O acesso direto hoje devolve 0 linhas nas quatro particoes testadas
-- (set local role anon/authenticated + rollback), mas somente porque TODAS as
-- policies dessas particoes sao `false`. Basta aparecer uma policy permissiva na
-- particao para a negacao deixar de existir; o desenho pede negacao permanente.

DO $mig$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.relname AS part
    FROM pg_policy p
    JOIN pg_class c ON c.oid = p.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND p.polname = 'deny_direct_partition_access'
      AND p.polpermissive
  LOOP
    EXECUTE format('DROP POLICY deny_direct_partition_access ON public.%I', r.part);
    EXECUTE format(
      'CREATE POLICY deny_direct_partition_access ON public.%I AS RESTRICTIVE FOR ALL TO PUBLIC USING (false) WITH CHECK (false)',
      r.part
    );
    RAISE NOTICE 'deny_direct_partition_access recriada como RESTRICTIVE em %', r.part;
  END LOOP;
END $mig$;

-- A funcao que cria particoes futuras precisa emitir a policy RESTRICTIVE.
CREATE OR REPLACE FUNCTION public.create_audit_log_partition(_month_start date)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_start   TIMESTAMPTZ := date_trunc('month', _month_start)::timestamptz;
  v_end     TIMESTAMPTZ := (date_trunc('month', _month_start) + interval '1 month')::timestamptz;
  v_name    TEXT        := format('audit_log_y%sm%s',
                                  to_char(v_start, 'YYYY'),
                                  to_char(v_start, 'MM'));
  v_exists  BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = v_name
  ) INTO v_exists;

  IF NOT v_exists THEN
    EXECUTE format(
      'CREATE TABLE public.%I PARTITION OF public.audit_log FOR VALUES FROM (%L) TO (%L)',
      v_name, v_start, v_end
    );
  END IF;

  -- Idempotente: garante RLS forcado + policy deny mesmo em particao pre-existente.
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', v_name);
  EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', v_name);

  IF NOT EXISTS (
    SELECT 1 FROM pg_policy p
    JOIN pg_class c ON c.oid = p.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = v_name
      AND p.polname = 'deny_direct_partition_access'
  ) THEN
    EXECUTE format(
      'CREATE POLICY deny_direct_partition_access ON public.%I AS RESTRICTIVE FOR ALL TO PUBLIC USING (false) WITH CHECK (false)',
      v_name
    );
  END IF;

  -- Escrita direta na particao nunca deve passar: o caminho e sempre o pai.
  EXECUTE format('REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.%I FROM PUBLIC, anon, authenticated', v_name);

  RETURN CASE WHEN v_exists THEN format('exists:%s', v_name) ELSE format('created:%s', v_name) END;
END;
$function$;