-- Desfaz 20270115100000_os_externa_vai_ao_supply.sql.
--
-- Volta tg_os_integration_enqueue() a versao de 20261203160000 (so Fast em
-- pronta/entregue; supply desligado) com o gatilho original, e remove os objetos
-- novos (regras, guardas e coluna da fila, payload, RPC do painel). Nada e apagado da fila: linhas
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

drop trigger if exists trg_os_integration_enqueue on public.service_orders;
CREATE TRIGGER trg_os_integration_enqueue
  AFTER UPDATE OF status ON public.service_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_os_integration_enqueue();

drop trigger if exists trg_integration_queue_a_os_envio on public.integration_queue;
drop trigger if exists trg_integration_queue_b_os_conferir on public.integration_queue;
drop trigger if exists trg_integration_queue_c_os_entregue on public.integration_queue;
drop function if exists public.tg_integration_queue_os_envio();
drop function if exists public.tg_integration_queue_os_conferir();
drop function if exists public.tg_integration_queue_os_entregue();
alter table public.integration_queue drop column if exists payload_em_envio;
drop function if exists public.integration_os_supply_envio(uuid);
drop function if exists public.integration_os_registrar_revisao(uuid, text, text, jsonb);
drop function if exists public.integration_os_entregue_a(uuid, text);
drop function if exists public.integration_os_divergiu(jsonb, jsonb);
drop function if exists public.integration_os_conteudo(jsonb);
drop function if exists public.integration_os_evento_payload(public.service_orders, text);
drop function if exists public.integration_os_motivo(public.service_orders, text, text);
drop function if exists public.integration_os_apta(public.service_orders, text, text);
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