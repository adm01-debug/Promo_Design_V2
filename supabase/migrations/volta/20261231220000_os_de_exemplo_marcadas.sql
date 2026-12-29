-- VOLTA de 20261231220000_os_de_exemplo_marcadas.sql
--
-- Desfaz so a marcacao: as 20 O.S. de exemplo voltam a nao ter o selo de teste
-- e a coluna sai. NENHUMA O.S. e apagada.
--
-- Aplicar:  psql "$SUPABASE_DB_URL" -f supabase/migrations/volta/20261231220000_os_de_exemplo_marcadas.sql
-- Depois:   reaplique a 20261231220000 normalmente para voltar ao estado atual.

begin;

alter table public.service_orders
  drop column if exists eh_teste;

commit;
