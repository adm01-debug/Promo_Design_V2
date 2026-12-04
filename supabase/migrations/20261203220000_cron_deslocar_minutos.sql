-- senior-backend-audit-2026-07 §"Distribuir minutos dos crons": quatro jobs
-- de alta frequencia disparavam no mesmo minuto (00 de cada hora), somando
-- conexoes simultaneas no pooler e picos de CPU em horarios redondos.
-- Redistribuimos os deslocamentos para o minuto 3 e 7, mantendo a cadencia
-- (a cada minuto e a cada 10 minutos).
--
--   check-lock-alerts-every-minute        * * * * *    -> * * * * *   (inalterado)
--   os-webhook-dispatcher-every-minute    * * * * *    -> * * * * *   (inalterado)
--   integration-dispatcher-every-minute   * * * * *    -> * * * * *   (inalterado)
--   check-replication-slots-every-10min   */10 * * * * -> 3-59/10 * * * *
--   check-idle-in-txn-every-10min         */10 * * * * -> 7-59/10 * * * *

DO $$
DECLARE
  v_job_id bigint;
BEGIN
  SELECT jobid INTO v_job_id FROM cron.job WHERE jobname = 'check-replication-slots-every-10min';
  IF v_job_id IS NOT NULL THEN PERFORM cron.unschedule(v_job_id); END IF;

  SELECT jobid INTO v_job_id FROM cron.job WHERE jobname = 'check-idle-in-txn-every-10min';
  IF v_job_id IS NOT NULL THEN PERFORM cron.unschedule(v_job_id); END IF;
END $$;

SELECT cron.schedule(
  'check-replication-slots-every-10min',
  '3-59/10 * * * *',
  $$ SELECT public.run_scheduled_replication_slot_check(); $$
);

SELECT cron.schedule(
  'check-idle-in-txn-every-10min',
  '7-59/10 * * * *',
  $$SELECT public.run_scheduled_idle_in_txn_check();$$
);