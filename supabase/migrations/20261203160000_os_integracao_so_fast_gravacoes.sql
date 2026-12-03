-- ---------------------------------------------------------------------------
-- Corrige a ordem de migrations: 20261125120000_integration_multi_destino.sql
-- recriou tg_os_integration_enqueue() DEPOIS de
-- 20261124111500_integracao_os_so_fast_gravacoes.sql, reintroduzindo o envio
-- para 'supply' e o status inexistente 'concluida' (a maquina de estados usa
-- 'entregue'). Em ambiente novo (preview branch, db reset) a versao errada
-- vencia; em producao o resultado dependia da ordem manual de aplicacao.
--
-- Decisao de negocio (docs/pendencias/PND-10-webhooks-erp.md, item 4): a OS
-- fechada tem UM destino, o Fast Gravacoes. O Supply passou a ser disparado
-- pelo Promo Champions quando o orcamento vira pedido.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.tg_os_integration_enqueue()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_payload jsonb;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  IF NEW.status = 'pronta' THEN
    v_payload := public.integration_os_payload(NEW);
    PERFORM public.integration_enqueue('service_order', NEW.id, 'os.closed', 'fast_gravacoes', v_payload);
  ELSIF NEW.status = 'entregue' THEN
    v_payload := public.integration_os_payload(NEW);
    PERFORM public.integration_enqueue('service_order', NEW.id, 'os.completed', 'fast_gravacoes', v_payload);
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.tg_os_integration_enqueue() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tg_os_integration_enqueue() TO service_role;

COMMENT ON FUNCTION public.tg_os_integration_enqueue() IS
  'Enfileira a OS em pronta (os.closed) e entregue (os.completed) apenas para fast_gravacoes.';

-- Eventos de Supply ainda pendentes nao serao entregues: o destino deixou de
-- existir no Design. Ficam 'skipped' com o motivo, nao 'dead' (nao houve falha).
UPDATE public.integration_queue
   SET status = 'skipped',
       last_error = 'destino supply desativado: OS fecha apenas para fast_gravacoes (PND-10)'
 WHERE destination = 'supply'
   AND status = 'pending';
