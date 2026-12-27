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
GRANT DELETE ON public.brand_guidelines, public.brand_guidelines_history, public.organizations
  TO anon, authenticated;
-- Corpos de antes, iguais aos do banco real (md5 acadb1a0 e 62f212cc).
CREATE OR REPLACE FUNCTION public.create_approval_token(_mockup_id uuid, _organization_id uuid, _created_by uuid, _client_name text DEFAULT NULL::text, _valid_days integer DEFAULT 7)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  _token text;
BEGIN
  IF _valid_days < 1 OR _valid_days > 90 THEN
    RAISE EXCEPTION 'valid_days fora do intervalo permitido (1..90)';
  END IF;

  -- Only the draft owner (or a service account) may mint a share link.
  IF _created_by IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.mockup_drafts d
      WHERE d.id = _mockup_id AND d.user_id = _created_by
    ) THEN
      RAISE EXCEPTION 'mockup nao encontrado ou sem permissao';
    END IF;
  ELSIF NOT EXISTS (SELECT 1 FROM public.mockup_drafts WHERE id = _mockup_id) THEN
    RAISE EXCEPTION 'mockup nao encontrado';
  END IF;

  _token := encode(gen_random_bytes(24), 'hex');

  INSERT INTO public.approval_tokens
    (token, mockup_id, organization_id, created_by, client_name, expires_at)
  VALUES
    (_token, _mockup_id, _organization_id, _created_by, _client_name,
     now() + make_interval(days => _valid_days))
  RETURNING token INTO _token;

  RETURN _token;
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_brand_share_token(_brand_guideline_id uuid, _organization_id uuid, _created_by uuid, _valid_days integer DEFAULT 30)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  _token text;
BEGIN
  IF _valid_days < 1 OR _valid_days > 90 THEN
    RAISE EXCEPTION 'valid_days fora do intervalo permitido (1..90)';
  END IF;

  -- Only a member with designer+ role in the org may mint a share link.
  IF _created_by IS NOT NULL THEN
    IF NOT has_any_role(
      _created_by, _organization_id,
      ARRAY['owner'::app_role, 'admin'::app_role, 'designer'::app_role]
    ) THEN
      RAISE EXCEPTION 'sem permissao para compartilhar o manual da marca';
    END IF;
  END IF;

  -- The guideline must exist and belong to the same org.
  IF NOT EXISTS (
    SELECT 1 FROM public.brand_guidelines g
    WHERE g.id = _brand_guideline_id
      AND g.organization_id = _organization_id
  ) THEN
    RAISE EXCEPTION 'manual nao encontrado ou sem permissao';
  END IF;

  _token := encode(gen_random_bytes(24), 'hex');

  INSERT INTO public.brand_share_tokens
    (token, brand_guideline_id, organization_id, created_by, expires_at)
  VALUES
    (_token, _brand_guideline_id, _organization_id, _created_by,
     now() + make_interval(days => _valid_days))
  RETURNING token INTO _token;

  RETURN _token;
END;
$function$;
COMMIT;
-- Os três nomes únicos continuam valendo só para os ativos: voltar ao índice inteiro falharia se
-- existir um ativo e um arquivado com o mesmo nome.
