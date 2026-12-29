-- =============================================================================
-- Os clientes de exemplo passam a ser marcados como teste.
--
-- POR QUE: a base nasceu com 8 clientes de demonstração, gravados juntos em 31/08/2026, com CNPJ que não
-- existe. Sem marca, eles se confundem com cliente de verdade no ensaio dos três pedidos.
--
-- O QUE ENTRA: `clients.eh_teste`, o mesmo nome que o Champions já usa, ligado só nesses 8. Nada é
-- apagado nem arquivado: eles continuam na lista, com a etiqueta "Teste". Pode rodar de novo.
--
-- VOLTA (o gatilho precisa do mesmo desligar/religar da ida, pelo mesmo motivo):
--   alter table public.clients disable trigger trg_validate_client_org;
--   update public.clients set eh_teste = false
--    where created_at >= '2026-08-31 17:00:00+00' and created_at < '2026-08-31 17:01:00+00';
--   alter table public.clients enable trigger trg_validate_client_org;
-- A coluna fica: apaga-la perderia a marca ja gravada.
-- =============================================================================

alter table public.clients add column if not exists eh_teste boolean not null default false;

comment on column public.clients.eh_teste is
  'Cadastro de teste ou de demonstração: não é cliente de verdade.';

-- O GATILHO DA ORGANIZACAO DESLIGA SO NESTA TRANSACAO: `trg_validate_client_org`
-- (20260513184438) exige que `auth.uid()` seja membro da organizacao do registro, e
-- numa migration nao ha usuario logado - a escrita morre com SQLSTATE P0001. E o mesmo
-- arranjo que a 20261231180000 usou. `ENABLE` e transacional no Postgres, entao a
-- guarda volta ligada no mesmo commit; se o UPDATE falhar, o DISABLE desfaz junto.
-- A guarda em si NAO muda. Desligar gatilho exige ser dono da tabela (`postgres`),
-- que e quem aplica a migration.
alter table public.clients disable trigger trg_validate_client_org;

update public.clients
   set eh_teste = true
 where not eh_teste
   and created_at >= '2026-08-31 17:00:00+00'
   and created_at <  '2026-08-31 17:01:00+00';

alter table public.clients enable trigger trg_validate_client_org;
