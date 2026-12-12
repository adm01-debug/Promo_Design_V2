-- Policies `TO public` valem também para o role `anon`, mas os helpers de RLS só
-- tinham EXECUTE para `authenticated` e `service_role`. Efeito medido em produção:
-- um visitante anônimo recebia `42501 permission denied for function has_any_role`
-- ao consultar qualquer tabela com policy pública (catalog_products, service_orders,
-- organizations, ...) — erro 500 no cliente em vez de lista vazia.
--
-- Como os predicados comparam `auth.uid()` (NULL para anon), conceder EXECUTE não
-- expõe nenhuma linha: apenas troca o erro por resultado vazio. Verificado em
-- transação contra produção: anon em catalog_products passa de 42501 para 0 linhas.

grant execute on function public.is_member_of(uuid, uuid) to anon;
grant execute on function public.has_any_role(uuid, uuid, public.app_role[]) to anon;
grant execute on function public.has_role(uuid, uuid, public.app_role) to anon;
grant execute on function public.mfa_policy_satisfied(uuid) to anon;
grant execute on function public.is_mfa_authenticated() to anon;