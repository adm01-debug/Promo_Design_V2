-- Motivo: tres helpers usados em policies de RLS continuam com EXECUTE para o papel
-- `anon`, resíduo do hardening de 12/12 (20261212160000_hardening_definer_nao_expostos).
--
-- Medido em 14/12 em producao:
--   public.is_member_of(uuid, uuid)            -> 68 policies, anon=X
--   public.has_any_role(uuid, uuid, app_role[]) -> 37 policies, anon=X
--   public.has_role(uuid, uuid, app_role)       ->  2 policies, anon=X
--   e ZERO policies concedidas ao papel `anon` em public (pg_policies.roles).
--
-- Como nenhuma policy e avaliada para `anon`, o EXECUTE nao serve para nada e so
-- abre um oraculo: um visitante nao autenticado pode chamar
-- `is_member_of(<uuid>, <org>)` e descobrir se aquele usuario pertence aquela
-- organizacao. As tres funcoes sao read-only e booleanas, mas a informacao e real.
--
-- `authenticated` e `service_role` mantem EXECUTE (sao quem avalia as policies).
-- A unica chamada RPC do codigo a `is_member_of` e a edge function
-- brand-guidelines-infer, que usa o client de service_role
-- (supabase/functions/brand-guidelines-infer/index.ts:109).

revoke execute on function public.is_member_of(uuid, uuid) from anon;
revoke execute on function public.has_any_role(uuid, uuid, public.app_role[]) from anon;
revoke execute on function public.has_role(uuid, uuid, public.app_role) from anon;
