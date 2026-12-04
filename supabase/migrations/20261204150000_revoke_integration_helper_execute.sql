-- Revoga EXECUTE publico das helpers de normalizacao/mapeamento de tecnica.
--
-- Causa: integration_norm_technique() e integration_fg_technique() sao
-- SECURITY INVOKER e herdavam o EXECUTE do default privilege do schema
-- public, o que permitia POST /rest/v1/rpc/integration_norm_technique com a
-- chave anon (sem login). Na pratica o anon recebia o mapeamento
-- tecnica -> fg_technique_id mesmo sem SELECT em integration_technique_map
-- (a policy da tabela exige auth.uid() IS NOT NULL).
--
-- Nenhuma das duas e chamada por src/ ou supabase/functions/ (grep vazio,
-- so aparecem em generated types). Sao usadas de dentro do banco:
--   * integration_norm_technique <- tg_integration_technique_map_normalize
--     (trigger, SECURITY DEFINER)
--   * integration_fg_technique  <- requeue_integration_event e o payload
--     do job (SECURITY DEFINER)
-- Portanto revogar de anon/authenticated nao quebra nada: quem chama roda
-- como owner e continua com acesso.

REVOKE EXECUTE ON FUNCTION public.integration_norm_technique(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.integration_fg_technique(text)   FROM PUBLIC, anon, authenticated;

DO $verif$
DECLARE
  v_expostas integer;
BEGIN
  SELECT count(*) INTO v_expostas
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname IN ('integration_norm_technique', 'integration_fg_technique')
    AND (has_function_privilege('anon', p.oid, 'EXECUTE')
         OR has_function_privilege('authenticated', p.oid, 'EXECUTE'));

  IF v_expostas > 0 THEN
    RAISE EXCEPTION 'Ainda ha % helper(s) de integracao executavel(is) por anon/authenticated', v_expostas;
  END IF;

  RAISE NOTICE 'ok: helpers de integracao sem EXECUTE publico';
END;
$verif$;
