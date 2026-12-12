-- Funcoes SECURITY DEFINER expostas ao role `authenticated` sem checagem de
-- autorizacao interna (advisor: authenticated_security_definer_function_executable).
--
--   * check_rls_enabled(): lista tabelas e estado de RLS do schema public. Uso interno,
--     nenhum chamador. Expunha metadados de infraestrutura a qualquer usuario logado.
--   * enqueue_os_webhook() / os_webhook_payload(): helpers do trigger
--     tg_os_webhook_enqueue (SECURITY DEFINER). Expostas, permitiam injetar payload
--     arbitrario na fila do ERP e reenviar evento ja entregue (duplicidade no ERP).
--   * dequeue_os_webhooks() / mark_os_webhook_delivered() / mark_os_webhook_failed():
--     ja checam current_setting('role') = 'service_role', mas o grant a authenticated
--     nao deveria existir.
--   * count_collection_assets(uuid) passa a SECURITY INVOKER: contar assets passa a
--     respeitar a RLS de dam_collection_assets (antes contava de qualquer colecao
--     apenas sabendo o uuid -- vazamento cross-tenant de metrica).

revoke execute on function public.check_rls_enabled() from authenticated, anon, public;
revoke execute on function public.enqueue_os_webhook(uuid, text, jsonb) from authenticated, anon, public;
revoke execute on function public.os_webhook_payload(public.service_orders, text) from authenticated, anon, public;
revoke execute on function public.dequeue_os_webhooks(integer) from authenticated, anon, public;
revoke execute on function public.mark_os_webhook_delivered(uuid) from authenticated, anon, public;
revoke execute on function public.mark_os_webhook_failed(uuid, text) from authenticated, anon, public;

alter function public.count_collection_assets(uuid) security invoker;