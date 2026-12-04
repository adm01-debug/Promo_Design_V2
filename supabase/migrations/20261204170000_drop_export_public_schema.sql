-- Remove public.export_public_schema(): funcao SECURITY DEFINER orfa.
-- Criada em 20260816120104 como apoio a migracao (consumida por migrate-helper/migrate-push,
-- deletadas nas PRs #119 e #124). Devolve somente metadados de estrutura do schema public,
-- nenhum dado de linha, e nao tem consumidor no codigo (o schema ja vive em
-- src/integrations/supabase/types.ts). Codigo privilegiado sem dono = superficie desnecessaria.

DROP FUNCTION IF EXISTS public.export_public_schema();

DO $verif$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'export_public_schema'
  ) THEN
    RAISE EXCEPTION 'export_public_schema ainda existe apos o drop';
  END IF;
END
$verif$;
