-- Desfaz 20270115100000_os_externa_vai_ao_supply.sql.
--
-- Volta tg_os_integration_enqueue() a versao de 20261203160000 (so Fast em
-- pronta/entregue; supply desligado), remove os objetos novos (guarda, payload,
-- gatilho de reavaliacao, RPC do painel). Nada e apagado da fila: linhas
-- 'skipped' com 'falta para o Supply: ...' ficam como historico e nao sao
-- entregues porque o adapter do Supply so envia o formato novo com `tipo`.

-- Corpo copiado letra por letra (caixa inclusive) de 20261203160000.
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

revoke execute on function public.tg_os_integration_enqueue() from public, anon, authenticated;
grant execute on function public.tg_os_integration_enqueue() to service_role;

drop trigger if exists tg_os_integration_reevalua_externa on public.service_orders;
drop function if exists public.tg_os_integration_reevalua_externa();
drop function if exists public.integration_os_supply_envio(uuid);
drop trigger if exists trg_integration_queue_supply_apta on public.integration_queue;
drop function if exists public.tg_integration_queue_supply_apta();
drop function if exists public.integration_os_supply_apta(public.service_orders);
drop function if exists public.integration_os_externa_payload(public.service_orders);
drop function if exists public.integration_os_externa_faltas(public.service_orders);
drop function if exists public.integration_os_arte_ref(public.service_orders);

-- Linhas que o gatilho novo gravou (envelope com `tipo`) voltam a 'skipped'
-- pelo motivo do PND-10; as antigas ja estavam skipped.
update public.integration_queue
   set status = 'skipped',
       last_error = 'destino supply desativado: OS fecha apenas para fast_gravacoes (PND-10)'
 where destination = 'supply'
   and status = 'pending'
   and payload ? 'tipo';