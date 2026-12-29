-- ---------------------------------------------------------------------------
-- A fila de webhooks de OS para o ERP para de receber evento.
--
-- Causa: o os-webhook-dispatcher foi aposentado (o Design passou a entregar
-- pelo integration-dispatcher), mas o trigger trg_os_webhook_enqueue continuou
-- gravando em os_webhook_queue a cada INSERT/UPDATE/DELETE de service_orders.
-- O dispatcher aposentado so anota motivo em linha `pending` e nunca a
-- descarta, entao o evento entrava na fila e ficava preso para sempre
-- (8 linhas em producao: 3 `dead` e 5 `pending` desde 23/11 e 29/12).
--
-- O que fica: nada que chegava ao ERP se perde. A entrega ao ERP continua
-- pelo integration_queue (trg_os_integration_enqueue -> integration_enqueue),
-- que ja e o caminho vivo e entrega com sucesso.
--
-- Caminho de volta: recriar o trigger
--   CREATE TRIGGER trg_os_webhook_enqueue AFTER INSERT OR UPDATE OR DELETE
--     ON public.service_orders FOR EACH ROW
--     EXECUTE FUNCTION public.tg_os_webhook_enqueue();
-- e religar o os-webhook-dispatcher com ERP_WEBHOOK_URL/ERP_WEBHOOK_SECRET.
-- tg_os_webhook_enqueue() e enqueue_os_webhook() ficam intactas.
-- ---------------------------------------------------------------------------

DROP TRIGGER IF EXISTS trg_os_webhook_enqueue ON public.service_orders;

-- ---------------------------------------------------------------------------
-- Reenviar pela fila aposentada passa a entregar pelo caminho vivo.
-- Antes devolvia a linha para `pending` numa fila que ninguem drena.
-- A autorizacao e a leitura do evento sao as mesmas de antes; o reenvio ganha
-- o destino `erp` no integration_queue.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.requeue_os_webhook(_event_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_os_id uuid;
  v_event text;
  v_payload jsonb;
  v_status text;
BEGIN
  SELECT q.os_id, q.event, q.payload, q.status
    INTO v_os_id, v_event, v_payload, v_status
    FROM public.os_webhook_queue q
   WHERE q.event_id = _event_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ERR_EVENT_NOT_FOUND';
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM public.service_orders so
     WHERE so.id = v_os_id
       AND (
         so.user_id = auth.uid()
         OR (
           so.organization_id IS NOT NULL
           AND public.is_member_of(auth.uid(), so.organization_id)
         )
       )
  ) THEN
    RAISE EXCEPTION 'ERR_NOT_MEMBER';
  END IF;

  IF v_status = 'delivered' THEN
    RAISE EXCEPTION 'ERR_ALREADY_DELIVERED';
  END IF;

  -- os.created/os.updated/os.deleted da fila aposentada nao tem par no
  -- caminho vivo: eles descreviam o objeto inteiro para o ERP. O evento que o
  -- integration_queue conhece e a transicao de status da OS.
  PERFORM public.integration_enqueue(
    'service_order',
    v_os_id,
    CASE v_event
      WHEN 'os.created' THEN 'os.created'
      WHEN 'os.deleted' THEN 'os.deleted'
      ELSE coalesce('os.' || (v_payload->>'status'), 'os.updated')
    END,
    'erp',
    coalesce(v_payload, '{}'::jsonb)
  );

  UPDATE public.os_webhook_queue
     SET status = 'dead',
         next_attempt_at = NULL,
         last_error =
           'Reenviado pelo integration_queue (destino erp); a fila '
           'os_webhook_queue foi aposentada.'
   WHERE event_id = _event_id;

  RETURN jsonb_build_object(
    'ok', true,
    'event_id', _event_id,
    'status', 'dead',
    'reenviado_para', 'integration_queue',
    'destino', 'erp');
END;
$function$;

REVOKE ALL ON FUNCTION public.requeue_os_webhook(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.requeue_os_webhook(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.requeue_os_webhook(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.requeue_os_webhook(uuid) TO service_role;

COMMENT ON TABLE public.os_webhook_queue IS
  'Fila aposentada. O trigger trg_os_webhook_enqueue parou de alimenta-la em '
  '20261231110000: a entrega de OS para os sistemas externos acontece em '
  'integration_queue. As linhas que restarem sao legado e podem ser '
  'reenviadas pelo painel (requeue_os_webhook -> integration_queue).';