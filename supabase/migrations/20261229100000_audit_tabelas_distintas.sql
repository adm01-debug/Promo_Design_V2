-- Migration: 20261229100000_audit_tabelas_distintas
-- O filtro por tabela do log de auditoria montava a lista de opcoes baixando
-- ate 2.000 linhas do proprio log e tirando os nomes no cliente: em
-- organizacao movimentada a lista vinha incompleta, sem aviso, e as tabelas
-- cujo nome caia no fim do alfabeto ficavam impossiveis de filtrar.
-- Uma RPC resolve de forma exata, em uma consulta indexada.
-- SECURITY DEFINER + checagem de vinculo: a funcao so responde pela
-- organizacao de quem chama, sem depender do RLS de quem consulta.

CREATE OR REPLACE FUNCTION public.audit_distinct_tables(_org uuid)
RETURNS SETOF text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT DISTINCT a.table_name
  FROM public.audit_log a
  WHERE a.organization_id = _org
    AND public.is_member_of(auth.uid(), _org)
  ORDER BY a.table_name;
$$;

REVOKE EXECUTE ON FUNCTION public.audit_distinct_tables(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.audit_distinct_tables(uuid) TO authenticated, service_role;
