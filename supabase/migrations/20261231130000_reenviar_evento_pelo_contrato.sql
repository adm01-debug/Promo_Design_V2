-- "Reenviar" da fila aposentada passa a usar o contrato da fila viva.
--
-- A 20261231110000 mandava o reenvio para o destino `erp`, que a integration_queue nao aceita
-- (integration_queue_destination_check) e o integration-dispatcher nao conhece: o botao dava erro.
-- E gravava vazio em next_attempt_at, que e obrigatorio.
-- Nao existe ERP generico: OS vai para o Fast Gravacoes, em dois momentos, como no gatilho
-- tg_os_integration_enqueue: `pronta` -> os.closed e `entregue` -> os.completed.
--
-- O reenvio manda a situacao ATUAL da OS. Nos demais status nao ha o que entregar, e a pessoa
-- recebe o motivo. O que ja foi entregue nao vai de novo, e OS excluida nao vai.
--
-- OS entregue so vai se o Fast Gravacoes ja recebeu o fechamento dela. Sem isso ele nao a conhece e
-- abriria um servico novo para uma peca que ja saiu.
--
-- VOLTA: recriar requeue_os_webhook pela 20261231110000.

CREATE OR REPLACE FUNCTION public.requeue_os_webhook(_event_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_fila public.os_webhook_queue;
  v_os public.service_orders;
  v_evento text;
BEGIN
  SELECT q.* INTO v_fila
    FROM public.os_webhook_queue q
   WHERE q.event_id = _event_id
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ERR_EVENT_NOT_FOUND';
  END IF;

  SELECT so.* INTO v_os
    FROM public.service_orders so
   WHERE so.id = v_fila.os_id
     AND so.deleted_at IS NULL
     AND (
       so.user_id = auth.uid()
       OR (
         so.organization_id IS NOT NULL
         AND public.is_member_of(auth.uid(), so.organization_id)
       )
     );

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ERR_NOT_MEMBER';
  END IF;

  IF v_fila.status = 'delivered' THEN
    RAISE EXCEPTION 'ERR_ALREADY_DELIVERED';
  END IF;

  v_evento := CASE v_os.status
    WHEN 'pronta' THEN 'os.closed'
    WHEN 'entregue' THEN 'os.completed'
  END;

  IF v_evento IS NULL THEN
    RAISE EXCEPTION 'ERR_SEM_DESTINO';
  END IF;

  IF EXISTS (
    SELECT 1
      FROM public.integration_queue i
     WHERE i.entity = 'service_order'
       AND i.entity_id = v_os.id
       AND i.event = v_evento
       AND i.destination = 'fast_gravacoes'
       AND i.status = 'delivered'
  ) THEN
    RAISE EXCEPTION 'ERR_ALREADY_DELIVERED';
  END IF;

  IF v_evento = 'os.completed' AND NOT EXISTS (
    SELECT 1
      FROM public.integration_queue i
     WHERE i.entity = 'service_order'
       AND i.entity_id = v_os.id
       AND i.event = 'os.closed'
       AND i.destination = 'fast_gravacoes'
       AND i.status = 'delivered'
  ) THEN
    RAISE EXCEPTION 'ERR_OS_DESCONHECIDA_NO_DESTINO';
  END IF;

  PERFORM public.integration_enqueue(
    'service_order', v_os.id, v_evento, 'fast_gravacoes', public.integration_os_payload(v_os)
  );

  UPDATE public.os_webhook_queue
     SET status = 'dead',
         last_error = 'Reenviado pelo integration_queue (fast_gravacoes); esta fila foi aposentada.'
   WHERE event_id = _event_id;

  RETURN jsonb_build_object(
    'ok', true,
    'event_id', _event_id,
    'status', 'dead',
    'reenviado_para', 'integration_queue',
    'destino', 'fast_gravacoes');
END;
$function$;

REVOKE ALL ON FUNCTION public.requeue_os_webhook(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.requeue_os_webhook(uuid) TO authenticated, service_role;

-- Auditoria amostral (20261231100000): com a competencia em branco, o fim do periodo saia de hoje e
-- a amostra somava o mes passado e o atual. O fim passa a ser um mes depois do inicio.
DO $$
DECLARE
  v_def text := pg_get_functiondef('public.auditoria_amostral_os(date,uuid)'::regprocedure);
  v_antes constant text := '(date_trunc(''month'', coalesce(p_competencia, now())) + interval ''1 month'')::date';
  v_novo text := replace(v_def, v_antes, '(v_comp + interval ''1 month'')::date');
BEGIN
  IF v_novo <> v_def THEN
    EXECUTE v_novo;
  ELSIF v_def !~ 'v_comp \+ interval' THEN
    RAISE EXCEPTION 'trecho nao encontrado em auditoria_amostral_os';
  END IF;
END $$;
