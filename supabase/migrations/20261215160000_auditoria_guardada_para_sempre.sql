-- Regra do dono (14 e 15/12/2026): nenhuma informacao e apagada do sistema.
--
-- Tres rotinas agendadas apagam, por idade, audit_log, status_audit_log (historico
-- de status da O.S.) e notifications ja lidas. Em producao a diaria ja apagou 87
-- linhas de auditoria e 40 mudancas de status (maintenance_runs, 15/12/2026).
--
--   cleanup-expired-data-daily           15 3 * * *  SELECT public.run_scheduled_cleanup_per_org();
--   cleanup-expired-data-per-org-weekly  0 3 * * 0   SELECT public.run_scheduled_cleanup_per_org();
--   weekly-cleanup-expired-data          0 3 * * 0   SELECT public.run_scheduled_cleanup();
--
-- So tira da agenda: nenhuma funcao e removida e nenhuma linha e tocada.
-- As tres so apagam essas tabelas; nenhuma limpeza tecnica sai junto.
-- ensure_audit_log_partitions (cria as particoes futuras) continua agendada.
--
-- Rollback: SELECT cron.schedule('<nome>', '<horario>', '<comando>') com os valores acima.

DO $agenda$
DECLARE
  _nome text;
BEGIN
  -- Replay em banco sem pg_cron: nao ha agenda para limpar.
  IF to_regclass('cron.job') IS NULL THEN
    RAISE NOTICE 'pg_cron ausente, nada a desagendar';
    RETURN;
  END IF;

  FOREACH _nome IN ARRAY ARRAY[
    'cleanup-expired-data-daily',
    'cleanup-expired-data-per-org-weekly',
    'weekly-cleanup-expired-data'
  ]
  LOOP
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = _nome) THEN
      PERFORM cron.unschedule(_nome);
      RAISE NOTICE 'cron: desagendado %', _nome;
    ELSE
      RAISE NOTICE 'cron: % ja ausente', _nome;
    END IF;
  END LOOP;
END
$agenda$;
