-- E144: "excluir" pela tela ou pela API vira arquivar. Nenhuma linha some.
--
-- Como funciona: quem hoje pode excluir (as policies de DELETE não mudam) continua mandando DELETE,
-- e um gatilho troca a exclusão por marca de arquivado. Vale para a tela atual, para telas antigas
-- em cache e para chamada direta à API.
--
-- Só para usuário (`authenticated` e `anon`). Cascata de chave estrangeira e rotina de manutenção
-- rodam com o dono da tabela ou com a chave de serviço e não passam pelo gatilho.
--
-- Ficam de fora, de propósito:
--   * dam_collection_assets e integration_technique_map: são ligações, a chave primária é o próprio
--     par, e a linha arquivada impediria ligar de novo. A exclusão já fica inteira no audit_log.
--   * organization_members e organization_invites: tirar alguém tem de cortar o acesso na hora.
--   * organizations: não se exclui pela API (item 5).

-- 1. Colunas -----------------------------------------------------------------------------------
DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY[
    'audit_alert_rules', 'audit_saved_views', 'catalog_products', 'product_categories',
    'client_contacts', 'clients', 'character_profiles', 'dam_collections', 'dam_saved_searches',
    'magic_up_prompts', 'magic_up_styles', 'magicup_history', 'mockup_drafts', 'notifications'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS archived_at timestamptz', _t);
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS archived_by uuid', _t);
  END LOOP;
END $$;

-- 2. Nome livre de novo depois de arquivar -------------------------------------------------------
DROP INDEX IF EXISTS public.uq_dam_saved_searches_org_user_name;
CREATE UNIQUE INDEX uq_dam_saved_searches_org_user_name
  ON public.dam_saved_searches (organization_id, user_id, lower(name)) WHERE archived_at IS NULL;

ALTER TABLE public.magic_up_prompts DROP CONSTRAINT IF EXISTS uq_magic_up_prompts_org_title;
DROP INDEX IF EXISTS public.uq_magic_up_prompts_org_title;
CREATE UNIQUE INDEX uq_magic_up_prompts_org_title
  ON public.magic_up_prompts (organization_id, title) WHERE archived_at IS NULL;

ALTER TABLE public.magic_up_styles DROP CONSTRAINT IF EXISTS uq_magic_up_styles_org_slug;
DROP INDEX IF EXISTS public.uq_magic_up_styles_org_slug;
CREATE UNIQUE INDEX uq_magic_up_styles_org_slug
  ON public.magic_up_styles (organization_id, slug) WHERE archived_at IS NULL;

-- 3. O gatilho -----------------------------------------------------------------------------------
-- SECURITY DEFINER: a policy de DELETE já autorizou a linha antes de o gatilho rodar; a de UPDATE
-- pode ser mais estreita, e a linha arquivada deixa de ser visível para quem arquivou.
CREATE OR REPLACE FUNCTION public.tg_arquivar_no_lugar_de_excluir()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  CASE TG_TABLE_NAME
    WHEN 'assets' THEN
      UPDATE public.assets SET is_archived = true WHERE id = OLD.id AND NOT is_archived;
    WHEN 'service_orders' THEN
      UPDATE public.service_orders SET deleted_at = now() WHERE id = OLD.id AND deleted_at IS NULL;
    WHEN 'videos' THEN
      UPDATE public.videos SET deleted_at = now() WHERE id = OLD.id AND deleted_at IS NULL;
    ELSE
      EXECUTE format(
        'UPDATE public.%I SET archived_at = now(), archived_by = auth.uid()
          WHERE id = $1 AND archived_at IS NULL', TG_TABLE_NAME) USING OLD.id;
  END CASE;

  -- O que a exclusão desligava em cascata continua sendo desligado.
  IF TG_TABLE_NAME = 'mockup_drafts' THEN
    -- Link de aprovação aberto deixa de mostrar um rascunho que saiu da lista.
    UPDATE public.approval_tokens SET expires_at = now()
     WHERE mockup_id = OLD.id AND status = 'pending' AND expires_at > now();
  ELSIF TG_TABLE_NAME = 'clients' THEN
    UPDATE public.brand_share_tokens t SET revoked_at = now()
      FROM public.brand_guidelines g
     WHERE g.id = t.brand_guideline_id AND g.client_id = OLD.id AND t.revoked_at IS NULL;
  ELSIF TG_TABLE_NAME = 'audit_alert_rules' THEN
    -- notify_audit_alert só olha is_active; regra arquivada não pode continuar avisando.
    UPDATE public.audit_alert_rules SET is_active = false WHERE id = OLD.id;
  ELSIF TG_TABLE_NAME = 'dam_collections' THEN
    WITH RECURSIVE filhas AS (
      SELECT id FROM public.dam_collections WHERE parent_id = OLD.id
      UNION
      SELECT c.id FROM public.dam_collections c JOIN filhas f ON c.parent_id = f.id
    )
    UPDATE public.dam_collections c SET archived_at = now(), archived_by = auth.uid()
      FROM filhas f WHERE c.id = f.id AND c.archived_at IS NULL;
  END IF;

  RETURN NULL; -- a exclusão não acontece
END;
$$;
REVOKE ALL ON FUNCTION public.tg_arquivar_no_lugar_de_excluir() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY[
    'audit_alert_rules', 'audit_saved_views', 'catalog_products', 'product_categories',
    'client_contacts', 'clients', 'character_profiles', 'dam_collections', 'dam_saved_searches',
    'magic_up_prompts', 'magic_up_styles', 'magicup_history', 'mockup_drafts', 'notifications',
    'assets', 'service_orders', 'videos'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.%I', _t);
    -- current_user na condição é o papel de quem mandou o DELETE.
    EXECUTE format(
      'CREATE TRIGGER trg_aa_arquivar_no_lugar_de_excluir BEFORE DELETE ON public.%I
         FOR EACH ROW WHEN (current_user IN (''authenticated'', ''anon''))
         EXECUTE FUNCTION public.tg_arquivar_no_lugar_de_excluir()', _t);
  END LOOP;
END $$;

-- 4. Arquivado sai das listas --------------------------------------------------------------------
DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY[
    'audit_alert_rules', 'audit_saved_views', 'catalog_products', 'product_categories',
    'client_contacts', 'clients', 'character_profiles', 'dam_collections', 'dam_saved_searches',
    'magic_up_prompts', 'magic_up_styles', 'magicup_history', 'mockup_drafts', 'notifications'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.%I', _t);
    EXECUTE format(
      'CREATE POLICY "Arquivado fica fora das listas" ON public.%I AS RESTRICTIVE
         FOR SELECT TO authenticated, anon USING (archived_at IS NULL)', _t);
  END LOOP;
END $$;

-- 5. O que não se exclui pela API -----------------------------------------------------------------
-- Diretriz de marca: há uma por cliente, e a tela grava por cima dela. O histórico dela é registro.
-- Organização: a cascata levaria junto tudo o que é dela, arquivado ou não.
REVOKE DELETE ON public.brand_guidelines, public.brand_guidelines_history, public.organizations
  FROM anon, authenticated;

-- 6. Ver e devolver o que foi arquivado (dono e administrador da organização) ---------------------
CREATE OR REPLACE FUNCTION public.listar_arquivados(_organization_id uuid, _tabela text)
RETURNS TABLE (id uuid, nome text, arquivado_em timestamptz, arquivado_por uuid)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _nome text;
BEGIN
  IF NOT public.has_any_role(auth.uid(), _organization_id, ARRAY['owner', 'admin']::app_role[])
     OR NOT public.mfa_policy_satisfied(_organization_id) THEN
    RAISE EXCEPTION 'sem permissao para ver arquivados' USING ERRCODE = '42501';
  END IF;
  _nome := CASE _tabela
    WHEN 'magic_up_prompts' THEN 'title'
    WHEN 'magicup_history' THEN 'id::text'
    WHEN 'catalog_products' THEN 'name' WHEN 'product_categories' THEN 'name'
    WHEN 'clients' THEN 'name' WHEN 'client_contacts' THEN 'name'
    WHEN 'character_profiles' THEN 'name' WHEN 'dam_collections' THEN 'name'
    WHEN 'magic_up_styles' THEN 'name' WHEN 'mockup_drafts' THEN 'name'
  END;
  IF _nome IS NULL THEN
    RAISE EXCEPTION 'tabela sem lista de arquivados: %', _tabela USING ERRCODE = '22023';
  END IF;
  RETURN QUERY EXECUTE format(
    'SELECT t.id, (t.%s)::text, t.archived_at, t.archived_by FROM public.%I t
      WHERE t.organization_id = $1 AND t.archived_at IS NOT NULL
      ORDER BY t.archived_at DESC LIMIT 500', _nome, _tabela) USING _organization_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.restaurar_arquivado(_tabela text, _id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _org uuid;
  _n integer;
BEGIN
  IF _tabela NOT IN ('catalog_products', 'product_categories', 'clients', 'client_contacts',
                     'character_profiles', 'dam_collections', 'magic_up_prompts', 'magic_up_styles',
                     'magicup_history', 'mockup_drafts') THEN
    RAISE EXCEPTION 'tabela sem restauracao: %', _tabela USING ERRCODE = '22023';
  END IF;
  EXECUTE format('SELECT organization_id FROM public.%I WHERE id = $1 AND archived_at IS NOT NULL',
                 _tabela) INTO _org USING _id;
  IF _org IS NULL
     OR NOT public.has_any_role(auth.uid(), _org, ARRAY['owner', 'admin']::app_role[])
     OR NOT public.mfa_policy_satisfied(_org) THEN
    RAISE EXCEPTION 'registro nao encontrado ou sem permissao' USING ERRCODE = '42501';
  END IF;
  EXECUTE format('UPDATE public.%I SET archived_at = NULL, archived_by = NULL WHERE id = $1',
                 _tabela) USING _id;
  GET DIAGNOSTICS _n = ROW_COUNT;
  RETURN _n = 1;
EXCEPTION WHEN unique_violation THEN
  RAISE EXCEPTION 'ja existe um registro ativo com esse nome' USING ERRCODE = '23505';
END;
$$;

REVOKE ALL ON FUNCTION public.listar_arquivados(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.restaurar_arquivado(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.listar_arquivados(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.restaurar_arquivado(text, uuid) TO authenticated;

-- 7. Link novo só para o que está ativo -----------------------------------------------------------
-- Os dois corpos são os atuais, com a condição de arquivado a mais.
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
      WHERE d.id = _mockup_id AND d.user_id = _created_by AND d.archived_at IS NULL
    ) THEN
      RAISE EXCEPTION 'mockup nao encontrado ou sem permissao';
    END IF;
  ELSIF NOT EXISTS (SELECT 1 FROM public.mockup_drafts WHERE id = _mockup_id AND archived_at IS NULL) THEN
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
      AND NOT EXISTS (SELECT 1 FROM public.clients c
                       WHERE c.id = g.client_id AND c.archived_at IS NOT NULL)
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
