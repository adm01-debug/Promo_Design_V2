-- =============================================================================
-- As ordens de servico de exemplo passam a ser marcadas como teste.
--
-- POR QUE: a base nasceu com 20 O.S. de demonstracao ("Cliente 1" a "Cliente 20"),
-- gravadas juntas em 31/08/2026 na organizacao de zeros. Sem marca, elas entram no
-- ensaio dos tres pedidos como se fossem O.S. de verdade. E o mesmo tratamento que a
-- 20261231200000 deu aos 8 clientes de exemplo.
--
-- O QUE ENTRA: `service_orders.eh_teste`, o mesmo nome que `clients.eh_teste` e que o
-- Champions ja usa. Nada e apagado nem arquivado: as O.S. continuam na lista, com a
-- etiqueta "Teste". Pode rodar de novo (o `where not eh_teste` torna idempotente).
--
-- A JANELA e `[17:00, 18:00)` de 31/08/2026 e nao `[17:00, 17:01)` como nos clientes:
-- a primeira O.S. nasceu as 17:17:17 e as demais as 17:17:48, entao a janela de um
-- minuto nao pegaria nenhuma. Nenhuma outra O.S. existe fora dela (sao 20 no total).
--
-- `service_orders` NAO tem guarda de organizacao (`trg_validate_*_org` existe so em
-- `clients` e `assets`, ver 20260513184438) e nao tem gatilho BEFORE, entao nao ha
-- gatilho a desligar aqui: e so o UPDATE.
--
-- VOLTA:
--   update public.service_orders set eh_teste = false
--    where created_at >= '2026-08-31 17:00:00+00' and created_at < '2026-08-31 18:00:00+00';
-- A coluna fica: apaga-la perderia a marca ja gravada.
-- =============================================================================

alter table public.service_orders add column if not exists eh_teste boolean not null default false;

comment on column public.service_orders.eh_teste is
  'Ordem de servico de teste ou de demonstracao: não é O.S. de verdade.';

update public.service_orders
   set eh_teste = true
 where not eh_teste
   and created_at >= '2026-08-31 17:00:00+00'
   and created_at <  '2026-08-31 18:00:00+00';
