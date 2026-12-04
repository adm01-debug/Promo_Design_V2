-- Auditoria 2026-12-04: 9 trigger functions ainda apareciam como RPC chamavel
-- (has_function_privilege('authenticated', ...) = true). Quatro delas, pior,
-- respondiam a `anon`:
--   brand_guidelines_snapshot, tg_client_design_patterns_updated_at,
--   tg_videos_validate_frames, tg_videos_validate_status.
--
-- Trigger function nunca precisa de EXECUTE para o papel do cliente: o Postgres
-- roda o corpo com o privilegio do dono do trigger, sem checar EXECUTE em
-- tempo de execucao. Expo-las via PostgREST so amplia superficie: qualquer
-- authenticated podia chamar validate_org_consistency() ou
-- handle_optimistic_locking() direto, fora da transacao que deveria ser delas.
--
-- O revoke anterior (20261204020000_revoke_trigger_functions_execute.sql) so
-- cobriu as funcoes SECURITY DEFINER. Estas sao SECURITY INVOKER, mas o
-- privilegio de EXECUTE vem do DEFAULT PRIVILEGES do schema, entao tambem
-- nascem concedidas. Aqui o revoke e nominal, funcao por funcao, para nao
-- depender de pg_proc varrido em tempo de execucao (era o que deixou passar).

REVOKE EXECUTE ON FUNCTION public.brand_guidelines_snapshot()        FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_optimistic_locking()         FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.increment_lock_version_column()     FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.tg_client_design_patterns_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.tg_videos_validate_frames()         FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.tg_videos_validate_status()         FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column()          FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.validate_org_consistency()          FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.validate_service_order()            FROM PUBLIC, anon, authenticated;

-- Verificacao: nenhuma trigger function de public pode ter EXECUTE para
-- anon ou authenticated. Aborta a migration se sobrar alguma.
DO $verif$
DECLARE
  v_rc record;
BEGIN
  FOR v_rc IN
    SELECT p.proname
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.prorettype = 'trigger'::regtype
       AND (has_function_privilege('anon', p.oid, 'EXECUTE')
            OR has_function_privilege('authenticated', p.oid, 'EXECUTE'))
  LOOP
    RAISE EXCEPTION 'trigger function % ainda executavel por anon/authenticated',
      v_rc.proname;
  END LOOP;

  -- Garante que os triggers continuam existindo: revogar EXECUTE nao os afeta,
  -- mas registra a prova no log do deploy.
  RAISE NOTICE 'ok: % triggers ativos usam trigger functions sem EXECUTE publico',
    (SELECT count(*) FROM pg_trigger t JOIN pg_proc p ON p.oid = t.tgfoid
      WHERE NOT t.tgisinternal AND p.prorettype = 'trigger'::regtype);
END
$verif$;