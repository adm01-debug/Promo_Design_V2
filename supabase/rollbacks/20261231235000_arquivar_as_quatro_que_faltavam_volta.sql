-- VOLTA de 20261231235000_arquivar_as_quatro_que_faltavam.sql
-- Devolve dam_collection_assets, integration_technique_map, organization_members e
-- organization_invites ao estado anterior: sem arquivamento, sem as colunas e com as
-- chaves originais de volta.
--
-- Trava: nenhuma tabela pode ter linha arquivada quando isto roda. Apagar as colunas
-- jogaria fora o registro de quem foi removido e quando; por isso o desfazer PARA com
-- erro em vez de destruir. Resolva (religue ou decida) e rode de novo.

DO $$
DECLARE
  _t text;
  _n bigint;
  _tabelas text[] := ARRAY[
    'dam_collection_assets', 'integration_technique_map',
    'organization_members', 'organization_invites'];
BEGIN
  FOREACH _t IN ARRAY _tabelas LOOP
    EXECUTE format('SELECT count(*) FROM public.%I WHERE arquivado_em IS NOT NULL', _t) INTO _n;
    IF _n > 0 THEN
      RAISE EXCEPTION 'volta_recusada: % tem % linha(s) arquivada(s)', _t, _n
        USING HINT = 'Religue ou confirme essas linhas antes de desfazer; o desfazer não apaga histórico.';
    END IF;
  END LOOP;
END $$;

-- Gatilho sai das quatro
DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY[
    'dam_collection_assets', 'integration_technique_map',
    'organization_members', 'organization_invites'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.%I', _t);
  END LOOP;
END $$;

-- Chaves originais de volta
DROP INDEX IF EXISTS public.uq_dam_collection_assets_vivo;
ALTER TABLE public.dam_collection_assets
  ADD CONSTRAINT dam_collection_assets_pkey PRIMARY KEY (collection_id, asset_id);

DROP INDEX IF EXISTS public.uq_integration_technique_map_vivo;
ALTER TABLE public.integration_technique_map
  ADD CONSTRAINT integration_technique_map_pkey PRIMARY KEY (promo_technique);

DROP INDEX IF EXISTS public.uq_organization_members_vivo;
ALTER TABLE public.organization_members
  ADD CONSTRAINT organization_members_organization_id_user_id_key UNIQUE (organization_id, user_id);

DROP INDEX IF EXISTS public.uq_organization_invites_vivo;
ALTER TABLE public.organization_invites
  ADD CONSTRAINT organization_invites_organization_id_email_key UNIQUE (organization_id, email);

-- O corpo tem de sair igual ao original: producao guarda prosrc terminando em 'END;'
-- sem quebra de linha. Por isso o $function$ fecha na mesma linha do END; -- com quebra,
-- o prosrc ganha um "\n" e o desfazer deixa de devolver o original.
CREATE OR REPLACE FUNCTION public.add_creator_as_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.organization_members (organization_id, user_id, role, invited_by)
  VALUES (NEW.id, NEW.created_by, 'owner', NEW.created_by)
  ON CONFLICT (organization_id, user_id) DO NOTHING;
  RETURN NEW;
END;$function$;
-- Ajudantes voltam sem a condição de arquivado
CREATE OR REPLACE FUNCTION public.is_member_of(_user_id uuid, _org_id uuid)

RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.organization_members
    WHERE user_id = _user_id AND organization_id = _org_id);
$function$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _org_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.organization_members
    WHERE user_id = _user_id AND organization_id = _org_id AND role = _role);
$function$;

-- has_any_role: mesma assinatura da produção, agora sem a condição de arquivado
CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid, _org_id uuid, _roles public.app_role[])
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.organization_members
    WHERE user_id = _user_id AND organization_id = _org_id AND role = ANY(_roles));
$function$;

-- Policies que esta migration criou saem
DROP POLICY IF EXISTS "Owners can remove members" ON public.organization_members;
DROP POLICY IF EXISTS "Members can view org members" ON public.organization_members;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.organization_members;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.organization_invites;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.dam_collection_assets;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.integration_technique_map;

-- A policy de leitura volta ANTES de qualquer outra: sem ela a tabela some para os membros
CREATE POLICY "Members can view org members" ON public.organization_members
  FOR SELECT TO authenticated
  USING (is_member_of((SELECT auth.uid()), organization_id));

-- Colunas saem por último
ALTER TABLE public.dam_collection_assets DROP COLUMN IF EXISTS arquivado_em, DROP COLUMN IF EXISTS arquivado_por;
ALTER TABLE public.integration_technique_map DROP COLUMN IF EXISTS arquivado_em, DROP COLUMN IF EXISTS arquivado_por;
ALTER TABLE public.organization_members DROP COLUMN IF EXISTS arquivado_em, DROP COLUMN IF EXISTS arquivado_por;
ALTER TABLE public.organization_invites DROP COLUMN IF EXISTS arquivado_em, DROP COLUMN IF EXISTS arquivado_por;

-- O gatilho principal perde os quatro casos (volta ao corpo de 20261229090000).
-- TEM de vir DEPOIS do DROP COLUMN acima: o corpo novo lê arquivado_em e arquivado_por
-- nas quatro tabelas, e recriar antes deixaria o gatilho apontando para coluna apagada.
DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.dam_collection_assets;
DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.integration_technique_map;
DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.organization_members;
DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.organization_invites;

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
