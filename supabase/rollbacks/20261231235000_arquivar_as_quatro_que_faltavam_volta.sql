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

-- add_creator_as_owner volta a poder usar ON CONFLICT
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
END;
$function$;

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

-- O gatilho principal perde os quatro casos (volta ao corpo de 20261229090000)
