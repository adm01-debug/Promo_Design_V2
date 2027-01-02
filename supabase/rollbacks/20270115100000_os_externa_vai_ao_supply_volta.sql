-- Desfaz 20270115100000_os_externa_vai_ao_supply.sql.
--
-- Volta tg_os_integration_enqueue() a versao de 20261203160000 (so Fast em
-- pronta/entregue; supply desligado), remove os objetos novos (guarda, payload,
-- gatilho de reavaliacao, RPC do painel). Nada e apagado da fila: linhas
-- 'skipped' com 'falta para o Supply: ...' ficam como historico e nao sao
-- entregues porque o adapter do Supply so envia o formato novo com `tipo`.

create or replace function public.tg_os_integration_enqueue()
returns trigger
language plpgsql security definer
set search_path = 'public'
as $$
declare
  v_payload jsonb;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if new.status = 'pronta' then
    v_payload := public.integration_os_payload(new);
    perform public.integration_enqueue('service_order', new.id, 'os.closed', 'fast_gravacoes', v_payload);
  elsif new.status = 'entregue' then
    v_payload := public.integration_os_payload(new);
    perform public.integration_enqueue('service_order', new.id, 'os.completed', 'fast_gravacoes', v_payload);
  end if;

  return new;
end;
$$;

revoke execute on function public.tg_os_integration_enqueue() from public, anon, authenticated;
grant execute on function public.tg_os_integration_enqueue() to service_role;

drop trigger if exists tg_os_integration_reevalua_externa on public.service_orders;
drop function if exists public.tg_os_integration_reevalua_externa();
drop function if exists public.integration_os_supply_envio(uuid);
drop function if exists public.integration_os_externa_payload(public.service_orders);
drop function if exists public.integration_os_externa_faltas(public.service_orders);
drop function if exists public.integration_os_arte_ref(public.service_orders);
drop function if exists public.integration_os_e_externa(public.service_orders);

-- Linhas que o gatilho novo gravou (envelope com `tipo`) voltam a 'skipped'
-- pelo motivo do PND-10; as antigas ja estavam skipped.
update public.integration_queue
   set status = 'skipped',
       last_error = 'destino supply desativado: OS fecha apenas para fast_gravacoes (PND-10)'
 where destination = 'supply'
   and status = 'pending'
   and payload ? 'tipo';