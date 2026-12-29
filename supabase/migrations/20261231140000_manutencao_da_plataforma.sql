-- Manutencao do banco: quem administra e o que ela pode fazer.
--
--   1. Administrar a plataforma e ser dono ou administrador da organizacao da plataforma. Papel em
--      outra organizacao vale so dentro dela.
--   2. Trilha, historico de status e avisos ficam guardados: nenhuma rotina apaga por prazo. Cada
--      chamada fica registrada em maintenance_runs como ignorada. Os prazos em `organizations`
--      deixam de ter efeito.
--   3. Os avisos de saude do banco vao para quem administra a plataforma.
--
-- A organizacao da plataforma e semeada aqui so quando existe exatamente uma. Fora disso ninguem
-- administra ate um registro ser gravado em `plataforma` pelo servidor.
--
-- VOLTA: recriar as funcoes pela versao anterior do historico; DROP FUNCTION public.organizacao_da_plataforma();
--   DROP TABLE public.plataforma; GRANT DELETE, TRUNCATE em audit_log, nas particoes e em status_audit_log a service_role.

-- 1. Quem administra ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.plataforma (
  unica boolean PRIMARY KEY DEFAULT true CHECK (unica),
  organization_id uuid NOT NULL REFERENCES public.organizations (id)
);
COMMENT ON TABLE public.plataforma IS
  'Uma linha: a organizacao cujos donos e administradores cuidam do banco inteiro. So o servidor le e grava.';
ALTER TABLE public.plataforma ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.plataforma FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.plataforma TO service_role;

INSERT INTO public.plataforma (organization_id)
SELECT o.id FROM public.organizations o
 WHERE (SELECT count(*) FROM public.organizations) = 1
ON CONFLICT (unica) DO NOTHING;

CREATE OR REPLACE FUNCTION public.organizacao_da_plataforma()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT organization_id FROM public.plataforma;
$function$;
REVOKE ALL ON FUNCTION public.organizacao_da_plataforma() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.organizacao_da_plataforma() TO service_role;

-- O nome ficou: 24 funcoes e 2 regras ja perguntam por ela.
CREATE OR REPLACE FUNCTION public.is_any_org_admin(_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE user_id = _user_id
      AND organization_id = public.organizacao_da_plataforma()
      AND role IN ('owner','admin')
  );
$function$;
COMMENT ON FUNCTION public.is_any_org_admin(uuid) IS
  'Administra a plataforma: dono ou administrador da organizacao gravada em `plataforma`.';

CREATE OR REPLACE FUNCTION public.integration_map_can_manage()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT public.is_any_org_admin(auth.uid());
$function$;

-- 2. e 3. Troca pontual: o resto do corpo de cada funcao fica igual ---------------------------------
DO $$
DECLARE
  v_f text;
  v_def text;
  v_novo text;
BEGIN
  -- Avisos de saude do banco: so para quem administra a plataforma.
  FOREACH v_f IN ARRAY ARRAY[
    'check_lock_alerts(integer)', 'check_connection_saturation_alerts(numeric)',
    'check_idle_in_txn_alerts(integer)', 'check_replication_slot_alerts(bigint)',
    'check_slo_regressions(integer,integer,numeric)', 'notify_maintenance_failure()'
  ] LOOP
    v_def := pg_get_functiondef(('public.' || v_f)::regprocedure);
    CONTINUE WHEN v_def ~ 'organizacao_da_plataforma';
    v_novo := regexp_replace(
      v_def,
      '(organization_members\s+WHERE\s+)(role\s+IN\s*\(''owner'',\s*''admin''\))',
      '\1organization_id = public.organizacao_da_plataforma() AND \2', 'g');
    IF v_novo = v_def THEN
      RAISE EXCEPTION 'trecho nao encontrado em %', v_f;
    END IF;
    EXECUTE v_novo;
  END LOOP;

  v_def := pg_get_functiondef('public.get_index_bloat_estimate(bigint,integer)'::regprocedure);
  IF v_def !~ 'is_any_org_admin' THEN
    v_novo := replace(
      v_def,
      'not (public.has_role(auth.uid(), ''admin'') or public.has_role(auth.uid(), ''owner''))',
      'not public.is_any_org_admin(auth.uid())');
    IF v_novo = v_def THEN
      RAISE EXCEPTION 'trecho nao encontrado em get_index_bloat_estimate';
    END IF;
    EXECUTE v_novo;
  END IF;
END $$;

-- 4. Nada e apagado por prazo --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cleanup_expired_data(
  _audit_retention_days integer DEFAULT 180,
  _notifications_read_retention_days integer DEFAULT 90,
  _status_audit_retention_days integer DEFAULT 365,
  _source text DEFAULT 'manual'::text,
  _triggered_by uuid DEFAULT NULL::uuid
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF _source = 'manual' AND auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'forbidden: service_role required';
  END IF;

  -- GUARD: trilha, historico e avisos ficam guardados para sempre (regra do dono).
  INSERT INTO public.maintenance_runs (triggered_by, source, status, duration_ms, finished_at, error_message)
  VALUES (_triggered_by, _source, 'skipped', 0, now(), 'Nada apagado: os registros ficam guardados');

  RETURN jsonb_build_object(
    'skipped', true,
    'reason', 'guarda_permanente',
    'audit_log_deleted', 0,
    'notifications_deleted', 0,
    'status_audit_deleted', 0,
    'duration_ms', 0,
    'executed_at', now()
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.cleanup_expired_data_for_org(
  _org_id uuid,
  _source text DEFAULT 'manual_per_org'::text,
  _triggered_by uuid DEFAULT NULL::uuid
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF _source = 'manual_per_org' AND auth.role() IS DISTINCT FROM 'service_role'
    AND NOT public.has_any_role(auth.uid(), _org_id, ARRAY['owner'::app_role, 'admin'::app_role]) THEN
    RAISE EXCEPTION 'forbidden: requires owner or admin role for this organization';
  END IF;

  -- GUARD: trilha, historico e avisos ficam guardados para sempre (regra do dono).
  INSERT INTO public.maintenance_runs (triggered_by, source, status, duration_ms, finished_at, error_message)
  VALUES (_triggered_by, _source, 'skipped', 0, now(), 'Nada apagado: os registros ficam guardados');

  RETURN jsonb_build_object(
    'ok', true,
    'skipped', true,
    'reason', 'guarda_permanente',
    'organization_id', _org_id,
    'audit_deleted', 0,
    'notifications_deleted', 0,
    'status_audit_deleted', 0,
    'duration_ms', 0
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.run_scheduled_cleanup_per_org()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT public.cleanup_expired_data(_source => 'cron_per_org');
$function$;

CREATE OR REPLACE FUNCTION public.drop_old_audit_log_partitions(_retention_months integer DEFAULT 12)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role'
     AND NOT public.is_any_org_admin(auth.uid()) THEN
    RAISE EXCEPTION 'forbidden: requires owner or admin role';
  END IF;
  -- GUARD: particao da trilha nao e descartada (regra do dono).
  RETURN jsonb_build_object('ok', true, 'skipped', true, 'reason', 'guarda_permanente', 'dropped', '[]'::jsonb);
END;
$function$;

-- Nem a chave do servidor apaga trilha e historico linha a linha.
DO $$
DECLARE
  v_t regclass;
BEGIN
  FOR v_t IN
    SELECT 'public.audit_log'::regclass
    UNION ALL SELECT 'public.status_audit_log'::regclass
    UNION ALL SELECT inhrelid::regclass FROM pg_inherits WHERE inhparent = 'public.audit_log'::regclass
  LOOP
    EXECUTE format('REVOKE DELETE, TRUNCATE ON %s FROM anon, authenticated, service_role', v_t);
  END LOOP;
END $$;

-- E a particao dos proximos meses nasce igual.
DO $$
DECLARE
  v_def text := pg_get_functiondef('public.create_audit_log_partition(date)'::regprocedure);
  v_antes constant text := 'ON public.%I FROM PUBLIC, anon, authenticated'', v_name);';
  v_novo text;
BEGIN
  IF v_def ~ 'REVOKE DELETE, TRUNCATE ON public.%I FROM service_role' THEN
    RETURN;
  END IF;
  v_novo := replace(v_def, v_antes, v_antes || E'\n  EXECUTE format(''REVOKE DELETE, TRUNCATE ON public.%I FROM service_role'', v_name);');
  IF v_novo = v_def THEN
    RAISE EXCEPTION 'trecho nao encontrado em create_audit_log_partition';
  END IF;
  EXECUTE v_novo;
END $$;
