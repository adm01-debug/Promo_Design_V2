-- =============================================================================
-- Os clientes de exemplo passam a ser marcados como teste.
--
-- POR QUE: a base nasceu com 8 clientes de demonstração, gravados juntos em 31/08/2026, com CNPJ que não
-- existe. Sem marca, eles se confundem com cliente de verdade no ensaio dos três pedidos.
--
-- O QUE ENTRA: `clients.eh_teste`, o mesmo nome que o Champions já usa, ligado só nesses 8. Nada é
-- apagado nem arquivado: eles continuam na lista, com a etiqueta "Teste". Pode rodar de novo.
--
-- VOLTA:
--   update public.clients set eh_teste = false
--    where created_at >= '2026-08-31 17:00:00+00' and created_at < '2026-08-31 17:01:00+00';
-- =============================================================================

alter table public.clients add column if not exists eh_teste boolean not null default false;

comment on column public.clients.eh_teste is
  'Cadastro de teste ou de demonstração: não é cliente de verdade.';

update public.clients
   set eh_teste = true
 where not eh_teste
   and created_at >= '2026-08-31 17:00:00+00'
   and created_at <  '2026-08-31 17:01:00+00';
