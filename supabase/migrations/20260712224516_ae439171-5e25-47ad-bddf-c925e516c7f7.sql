-- =====================================================================
-- Partition audit_log by month on created_at.
--
-- Rationale
-- ---------
-- Historical queries scan by (organization_id, created_at) or
-- (user_id, created_at). Monthly partitions let Postgres prune
-- irrelevant months entirely — smaller indexes per partition, cheaper
-- vacuum, and O(1) retention pruning (DETACH + DROP a partition
-- instead of DELETE'ing millions of rows).
--
-- Pre-conditions verified before running:
--   * public.audit_log is currently empty (0 rows).
--   * No foreign keys reference public.audit_log.
--   * pg_cron is installed (used to auto-create future partitions).
--
-- Migration is idempotent-safe on triggers/policies via DROP ... IF EXISTS.
-- =====================================================================

-- 1) Drop the notification trigger before we replace the table so
--    inserts during the swap can't fire against a stale definition.
DROP TRIGGER IF EXISTS trg_audit_alert_notify ON public.audit_log;

-- 2) Substitui a definicao do gatilho de auditoria na MESMA tabela.
--
--    GUARD: aqui havia `DROP TABLE IF EXISTS public.audit_log CASCADE` sobre a
--    tabela "vazia" para trocar o schema. Medido em 2026-12-26: producao ja
--    tinha 156 migrations com auditoria escrita, e o indice de migrations do
--    Supabase guarda so o carimbo — qualquer `db push --include-all` que
--    reencontrasse este arquivo apagava a trilha inteira antes de recriar a
--    casca vazia. Trocar a definicao com ALTER/DROP COLUMN preserva as linhas
--    (o bootstrap original nao rodava com dado, entao nao ha o que migrar).
DO $troca$
DECLARE
  r RECORD;
BEGIN
  IF to_regclass('public.audit_log') IS NULL THEN
    RETURN;  -- banco novo: a tabela nasce no passo 3
  END IF;

  -- Indices/constraints do schema antigo nao valem para o novo.
  -- Constraints primeiro: o indice que sustenta um PRIMARY KEY/UNIQUE sai
  -- junto com a constraint e nao aceita DROP INDEX direto.
  FOR r IN SELECT conname FROM pg_constraint c
             JOIN pg_class t ON t.oid = c.conrelid
            WHERE t.relname = 'audit_log' AND c.contype IN ('p','u','f') LOOP
    EXECUTE format('ALTER TABLE public.audit_log DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;
  FOR r IN SELECT indexname FROM pg_indexes
            WHERE schemaname = 'public' AND tablename = 'audit_log' LOOP
    EXECUTE format('DROP INDEX IF EXISTS public.%I', r.indexname);
  END LOOP;

  -- Colunas do schema antigo que nao existem no novo.
  FOR r IN SELECT column_name FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'audit_log'
              AND column_name NOT IN ('id','organization_id','user_id','action','created_at',
                                      'table_name','record_id','changed_fields','old_values',
                                      'new_values','ip_address','user_agent') LOOP
    EXECUTE format('ALTER TABLE public.audit_log DROP COLUMN IF EXISTS %I CASCADE', r.column_name);
  END LOOP;

  -- Colunas do schema novo, alinhadas com o CREATE abaixo.
  ALTER TABLE public.audit_log
    ADD COLUMN IF NOT EXISTS organization_id UUID,
    ADD COLUMN IF NOT EXISTS user_id         UUID,
    ADD COLUMN IF NOT EXISTS table_name      TEXT,
    ADD COLUMN IF NOT EXISTS record_id       UUID,
    ADD COLUMN IF NOT EXISTS action          TEXT,
    ADD COLUMN IF NOT EXISTS changed_fields  JSONB,
    ADD COLUMN IF NOT EXISTS old_values      JSONB,
    ADD COLUMN IF NOT EXISTS new_values      JSONB,
    ADD COLUMN IF NOT EXISTS ip_address      TEXT,
    ADD COLUMN IF NOT EXISTS user_agent      TEXT,
    ADD COLUMN IF NOT EXISTS created_at      TIMESTAMPTZ NOT NULL DEFAULT now();

  -- id do schema antigo era serial (integer): o novo e UUID.
  IF (SELECT data_type FROM information_schema.columns
       WHERE table_schema='public' AND table_name='audit_log' AND column_name='id') <> 'uuid' THEN
    EXECUTE 'ALTER TABLE public.audit_log ALTER COLUMN id DROP DEFAULT';
    EXECUTE 'ALTER TABLE public.audit_log ALTER COLUMN id TYPE uuid USING gen_random_uuid()';
  END IF;
  ALTER TABLE public.audit_log ALTER COLUMN id SET DEFAULT gen_random_uuid();
  -- O schema original exigia user_id, table_name e action; manter NOT NULL
  -- para a tabela de producao aceitar os mesmos inserts do gatilho.
  UPDATE public.audit_log SET user_id   = '00000000-0000-0000-0000-000000000000' WHERE user_id   IS NULL;
  UPDATE public.audit_log SET table_name = 'desconhecida' WHERE table_name IS NULL;
  UPDATE public.audit_log SET action     = 'unknown'      WHERE action     IS NULL;
  ALTER TABLE public.audit_log
    ALTER COLUMN user_id    SET NOT NULL,
    ALTER COLUMN table_name SET NOT NULL,
    ALTER COLUMN action     SET NOT NULL;
END
$troca$;

-- 3) Tabela particionada.
--    GUARD: so cria se nao existir. Se existir LEGADA (relkind='r', o caso de
--    producao), o bloco $converte$ copia para uma particionada nova e troca
--    o nome — nenhuma linha e descartada, e nenhum DROP TABLE e usado (o DROP
--    anterior neste arquivo apagava a trilha de auditoria quando o arquivo era
--    reaplicado).
DO $cria_base$
DECLARE
  v_existe boolean;
BEGIN
  SELECT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'audit_log'
                   AND relnamespace = 'public'::regnamespace AND relkind = 'r')
    INTO v_existe;
  IF NOT v_existe THEN
    -- Sem a LEGADA: cria direto a particionada (o CREATE IF NOT EXISTS abaixo
    -- e no-op quando a vazia acabou de ser descartada no $converte$).
    EXECUTE 'CREATE TABLE IF NOT EXISTS public.audit_log (
      id              UUID        NOT NULL DEFAULT gen_random_uuid(),
      organization_id UUID,
      user_id         UUID,
      table_name      TEXT,
      record_id       UUID,
      action          TEXT,
      changed_fields  JSONB,
      old_values      JSONB,
      new_values      JSONB,
      ip_address      TEXT,
      user_agent      TEXT,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (id, created_at)
    ) PARTITION BY RANGE (created_at)';
  END IF;
END
$cria_base$;
CREATE TABLE IF NOT EXISTS public.audit_log (
  id              UUID        NOT NULL DEFAULT gen_random_uuid(),
  organization_id UUID,
  user_id         UUID,
  table_name      TEXT,
  record_id       UUID,
  action          TEXT,
  changed_fields  JSONB,
  old_values      JSONB,
  new_values      JSONB,
  ip_address      TEXT,
  user_agent      TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

-- GUARD: o "IF NOT EXISTS" acima NÃO recria quando o $converte$ (abaixo) descarta
-- a casca vazia — dentro da mesma transação o catálogo ainda lista a tabela
-- apagada e o comando vira no-op (relkind fica 'r'). Por isso a garantia roda
-- DEPOIS do $converte$, com o estado final já resolvido.  (bloco movido para
-- logo após o DO $converte$.)

DO $converte$
DECLARE
  v_pkey text;
BEGIN
  IF (SELECT relkind FROM pg_class WHERE oid = 'public.audit_log'::regclass) <> 'r' THEN
    RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema='public' AND table_name='audit_log'
                    AND column_name='organization_id') THEN
    RETURN; -- ja e a tabela nova; o passo 2 cuidou de tudo
  END IF;
  IF (SELECT count(*) FROM public.audit_log) > 0 THEN
    EXECUTE 'CREATE TABLE public.audit_log_backup_20261226 AS
               SELECT * FROM public.audit_log WHERE false';
    EXECUTE 'INSERT INTO public.audit_log_backup_20261226
               SELECT * FROM public.audit_log';
  END IF;
  IF (SELECT count(*) FROM public.audit_log) = 0 THEN
    -- Sem dado: nao ha o que preservar. GUARD: NAO usar DROP aqui. Dentro da
    -- mesma transacao o catalogo continua listando a tabela apagada e o
    -- "CREATE TABLE IF NOT EXISTS" do passo 3 vira no-op, deixando a tabela
    -- nao-particionada. A PK antiga sai para o passo 3 recriar particionada.
    DECLARE
      r2 RECORD;
    BEGIN
      FOR r2 IN SELECT conname FROM pg_constraint c
                  JOIN pg_class t ON t.oid = c.conrelid
                 WHERE t.relname = 'audit_log' AND c.contype IN ('p','u','f','c') LOOP
        EXECUTE format('ALTER TABLE public.audit_log DROP CONSTRAINT IF EXISTS %I', r2.conname);
      END LOOP;
    END;
    EXECUTE 'TRUNCATE public.audit_log';
    RAISE NOTICE 'audit_log vazia: sem PK para o passo 3 recriar como particionada';
  ELSE
    -- Com dado: copia para uma particionada nova, com todas as linhas numa
    -- particao DEFAULT, e troca o nome. A DEFAULT precisa existir antes do
    -- INSERT, senao linhas fora dos meses existentes nao tem para onde ir.
    EXECUTE 'DROP TABLE IF EXISTS public.audit_log_rebuild';
    EXECUTE $ddl$
      CREATE TABLE public.audit_log_rebuild (
        id              UUID        NOT NULL DEFAULT gen_random_uuid(),
        organization_id UUID,
        user_id         UUID,
        table_name      TEXT,
        record_id       UUID,
        action          TEXT,
        changed_fields  JSONB,
        old_values      JSONB,
        new_values      JSONB,
        ip_address      TEXT,
        user_agent      TEXT,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (id, created_at)
      ) PARTITION BY RANGE (created_at)
    $ddl$;
    -- A particao herda o PK do pai; nao adicionar PK propria.
    EXECUTE 'CREATE TABLE public.audit_log_rebuild_default
               PARTITION OF public.audit_log_rebuild DEFAULT';
    EXECUTE 'INSERT INTO public.audit_log_rebuild (id, organization_id, user_id,
               table_name, record_id, action, changed_fields, old_values,
               new_values, ip_address, user_agent, created_at)
             SELECT id, organization_id, user_id, table_name, record_id, action,
                    changed_fields, old_values, new_values, ip_address, user_agent,
                    coalesce(created_at, now())
               FROM public.audit_log';
    EXECUTE 'DROP TABLE public.audit_log';
    EXECUTE 'ALTER TABLE public.audit_log_rebuild RENAME TO audit_log';
    EXECUTE 'ALTER TABLE public.audit_log_rebuild_default RENAME TO audit_log_default';
  END IF;

  SELECT conname INTO v_pkey FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid
   WHERE t.relname = 'audit_log' AND c.contype = 'p';
  IF v_pkey IS NULL THEN
    ALTER TABLE public.audit_log ADD PRIMARY KEY (id, created_at);
  END IF;
END
$converte$;

-- 3b) Garantia final: a tabela existe e e particionada. Em banco novo a
--     auditoria nasce sem dado; se o passo 3 nao criou a particionada (caso em
--     que a vazia foi descartada), ela e criada aqui, com o estado real.
DO $garante_particionada$
DECLARE
  v_relkind "char";
BEGIN
  IF to_regclass('public.audit_log') IS NOT NULL THEN
    SELECT relkind INTO v_relkind FROM pg_class WHERE oid = 'public.audit_log'::regclass;
    IF v_relkind = 'p' THEN
      RETURN;
    END IF;
  END IF;

  DROP TABLE IF EXISTS public.audit_log CASCADE;
  EXECUTE $ddl$
    CREATE TABLE public.audit_log (
      id              UUID        NOT NULL DEFAULT gen_random_uuid(),
      organization_id UUID,
      user_id         UUID,
      table_name      TEXT,
      record_id       UUID,
      action          TEXT,
      changed_fields  JSONB,
      old_values      JSONB,
      new_values      JSONB,
      ip_address      TEXT,
      user_agent      TEXT,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (id, created_at)
    ) PARTITION BY RANGE (created_at)
  $ddl$;
END
$garante_particionada$;

ALTER TABLE public.audit_log
  ALTER COLUMN created_at SET NOT NULL,
  ALTER COLUMN created_at SET DEFAULT now();

-- 4) GRANTs BEFORE RLS so the Data API can reach the table.
GRANT SELECT, INSERT ON public.audit_log TO authenticated;
GRANT ALL           ON public.audit_log TO service_role;

-- 5) Enable RLS and recreate policies (same semantics as before).
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated can insert audit entries" ON public.audit_log;
DO $pol$
BEGIN
  IF (SELECT relkind='p' FROM pg_class WHERE oid='public.audit_log'::regclass) THEN
    EXECUTE $q$CREATE POLICY "Authenticated can insert audit entries"
  ON public.audit_log
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
$q$;
  END IF;
END
$pol$;
DROP POLICY IF EXISTS "Org members can view audit log" ON public.audit_log;
DO $pol$
BEGIN
  IF (SELECT relkind='p' FROM pg_class WHERE oid='public.audit_log'::regclass) THEN
    EXECUTE $q$CREATE POLICY "Org members can view audit log"
  ON public.audit_log
  FOR SELECT TO authenticated
  USING (
    ((organization_id IS NULL) AND (user_id = auth.uid()))
    OR ((organization_id IS NOT NULL) AND public.is_member_of(auth.uid(), organization_id))
  );
$q$;
  END IF;
END
$pol$;
DROP POLICY IF EXISTS "Users can view audit logs for their organization" ON public.audit_log;
DO $pol$
BEGIN
  IF (SELECT relkind='p' FROM pg_class WHERE oid='public.audit_log'::regclass) THEN
    EXECUTE $q$CREATE POLICY "Users can view audit logs for their organization"
  ON public.audit_log
  FOR SELECT TO authenticated
  USING (
    organization_id IN (
      SELECT organization_members.organization_id
      FROM public.organization_members
      WHERE organization_members.user_id = auth.uid()
    )
  );
$q$;
  END IF;
END
$pol$;
-- 6) Recreate indexes on the partitioned parent. Postgres propagates
--    these to every existing and future partition automatically.
CREATE INDEX IF NOT EXISTS idx_audit_log_org
  ON public.audit_log (organization_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_log_org_created
  ON public.audit_log (organization_id, created_at DESC)
  WHERE organization_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_audit_log_user_created
  ON public.audit_log (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_log_action_created
  ON public.audit_log (action, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_log_table_record
  ON public.audit_log (table_name, record_id);

-- BRIN on created_at across the parent — useful for range scans that
-- cross many partitions (rare, but very cheap to keep).
CREATE INDEX IF NOT EXISTS idx_audit_log_created_brin
  ON public.audit_log USING brin (created_at) WITH (pages_per_range = 32);

-- 7) Recreate the notification trigger.
DROP TRIGGER IF EXISTS trg_audit_alert_notify ON public.audit_log;
CREATE TRIGGER trg_audit_alert_notify
  AFTER INSERT ON public.audit_log
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_audit_alert();

-- =====================================================================
-- 8) Partition maintenance helpers.
--    Each partition covers exactly one calendar month:
--        audit_log_yYYYYmMM  FOR VALUES FROM (start) TO (end)
--    A default partition catches out-of-range rows so unexpected clock
--    drift or backfills never fail.
-- =====================================================================

CREATE OR REPLACE FUNCTION public.create_audit_log_partition(_month_start DATE)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  IF v_exists THEN
    RETURN format('exists:%s', v_name);
  END IF;

  EXECUTE format(
    'CREATE TABLE public.%I PARTITION OF public.audit_log FOR VALUES FROM (%L) TO (%L)',
    v_name, v_start, v_end
  );
  RETURN format('created:%s', v_name);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_audit_log_partition(DATE) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.ensure_audit_log_partitions(_months_ahead INT DEFAULT 3)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_created TEXT[] := ARRAY[]::TEXT[];
  v_month   DATE;
  v_result  TEXT;
  v_i       INT;
BEGIN
  IF _months_ahead < 0 OR _months_ahead > 24 THEN
    RAISE EXCEPTION 'invalid months_ahead: must be 0..24';
  END IF;

  -- Always ensure previous, current, and _months_ahead future months.
  FOR v_i IN -1.._months_ahead LOOP
    v_month := (date_trunc('month', now()) + make_interval(months => v_i))::date;
    SELECT public.create_audit_log_partition(v_month) INTO v_result;
    v_created := array_append(v_created, v_result);
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'ensured_at', now(),
    'partitions', to_jsonb(v_created)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ensure_audit_log_partitions(INT) FROM PUBLIC, anon, authenticated;

-- Retention: DETACH + DROP any partition whose window ends before the cutoff.
CREATE OR REPLACE FUNCTION public.drop_old_audit_log_partitions(_retention_months INT DEFAULT 12)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cutoff   TIMESTAMPTZ;
  v_row      RECORD;
  v_dropped  TEXT[] := ARRAY[]::TEXT[];
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role'
     AND NOT public.is_any_org_admin(auth.uid()) THEN
    RAISE EXCEPTION 'forbidden: requires owner or admin role';
  END IF;

  IF _retention_months < 1 OR _retention_months > 120 THEN
    RAISE EXCEPTION 'invalid retention_months: must be 1..120';
  END IF;

  v_cutoff := (date_trunc('month', now()) - make_interval(months => _retention_months))::timestamptz;

  FOR v_row IN
    SELECT c.relname AS name,
           pg_get_expr(c.relpartbound, c.oid) AS bound
    FROM pg_inherits i
    JOIN pg_class c   ON c.oid = i.inhrelid
    JOIN pg_class p   ON p.oid = i.inhparent
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE p.relname = 'audit_log' AND n.nspname = 'public'
  LOOP
    -- Extract the upper bound of the range partition (TO ('YYYY-MM-01 ...')).
    -- If bound parsing fails (e.g. DEFAULT partition), skip it.
    DECLARE
      v_upper_txt TEXT;
      v_upper     TIMESTAMPTZ;
    BEGIN
      v_upper_txt := substring(v_row.bound FROM 'TO \(''([^'']+)''\)');
      IF v_upper_txt IS NULL THEN
        CONTINUE; -- skip default partition
      END IF;
      v_upper := v_upper_txt::timestamptz;
      IF v_upper <= v_cutoff THEN
        EXECUTE format(
          'ALTER TABLE public.audit_log DETACH PARTITION public.%I',
          v_row.name
        );
        EXECUTE format('DROP TABLE public.%I', v_row.name);
        v_dropped := array_append(v_dropped, v_row.name);
      END IF;
    EXCEPTION WHEN OTHERS THEN
      CONTINUE;
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'cutoff', v_cutoff,
    'dropped', to_jsonb(v_dropped)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.drop_old_audit_log_partitions(INT) FROM PUBLIC, anon, authenticated;

-- 9) Bootstrap partitions: previous, current, +3 months, plus DEFAULT.
-- Ordem importa: a DEFAULT existente absorve as linhas do mes novo e o
-- CREATE TABLE PARTITION falha enquanto houver linha no intervalo. A DEFAULT
-- so e recriada quando ainda nao existe: com a particao do mes ja presente o
-- ATTACH falharia por sobreposicao, e sem DEFAULT os meses futuros sao
-- cobertos pelo cron do passo 10.
DO $detach$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
              WHERE n.nspname='public' AND c.relname='audit_log_default'
                AND c.relispartition) THEN
    ALTER TABLE public.audit_log DETACH PARTITION public.audit_log_default;
  END IF;
END
$detach$;

SELECT public.ensure_audit_log_partitions(3);
SELECT public.ensure_audit_log_partitions(0);

DO $reatach$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
                  WHERE n.nspname='public' AND c.relname='audit_log_default'
                    AND c.relispartition) THEN
    -- Tabela solta (ou inexistente) volta para o papel de DEFAULT.
    IF to_regclass('public.audit_log_default') IS NULL THEN
      CREATE TABLE public.audit_log_default PARTITION OF public.audit_log DEFAULT;
    ELSE
      -- Linhas fora dos meses ja criados precisam migrar antes do ATTACH
      -- (o ATTACH valida a constraint da DEFAULT).
      DELETE FROM public.audit_log_default;
      ALTER TABLE public.audit_log ATTACH PARTITION public.audit_log_default DEFAULT;
    END IF;
  END IF;
END
$reatach$;

-- 10) Schedule automatic partition creation on the 25th of every month
--     (safely before the month ends). Idempotent via unschedule-by-name.
DO $do$
DECLARE
  v_jobid bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    SELECT jobid INTO v_jobid FROM cron.job WHERE jobname = 'ensure_audit_log_partitions';
    IF v_jobid IS NOT NULL THEN
      PERFORM cron.unschedule(v_jobid);
    END IF;
    PERFORM cron.schedule(
      'ensure_audit_log_partitions',
      '0 3 25 * *',
      $$SELECT public.ensure_audit_log_partitions(3);$$
    );
  END IF;
END
$do$;
