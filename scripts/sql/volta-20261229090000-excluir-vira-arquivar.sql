-- Volta da 20261229090000. Fica fora de supabase/migrations de propósito: lá, desfaria a mudança.
-- As colunas ficam, com quem arquivou e quando. O que estava arquivado volta a aparecer nas listas.
BEGIN;
DO $$
DECLARE _t text;
BEGIN
  FOR _t IN SELECT c.relname FROM pg_trigger g JOIN pg_class c ON c.oid = g.tgrelid
             WHERE g.tgname = 'trg_aa_arquivar_no_lugar_de_excluir' LOOP
    EXECUTE format('DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.%I', _t);
    EXECUTE format('DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.%I', _t);
  END LOOP;
END $$;
DROP FUNCTION IF EXISTS public.tg_arquivar_no_lugar_de_excluir();
DROP FUNCTION IF EXISTS public.listar_arquivados(uuid, text);
DROP FUNCTION IF EXISTS public.restaurar_arquivado(text, uuid);
GRANT DELETE ON public.brand_guidelines TO anon, authenticated;
COMMIT;
-- Os três nomes únicos continuam valendo só para os ativos: voltar ao índice inteiro falharia se
-- existir um ativo e um arquivado com o mesmo nome.
