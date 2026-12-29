-- E144, fechamento: as quatro tabelas que ainda apagavam de verdade.
--
-- A migration 20261229090000 deixou estas quatro de fora de propósito, com razão:
--   * dam_collection_assets e integration_technique_map: a chave primária é o par,
--     então uma linha arquivada impediria ligar de novo;
--   * organization_members e organization_invites: tirar alguém tem de cortar o
--     acesso na hora.
--
-- Aqui cada uma resolve o próprio caso sem perder a regra do dono (nada some):
--   1. As de ligação (par) ganham arquivado_em e a chave passa a ser única só
--      entre as não arquivadas; os ajudantes de permissão já ignoram as arquivadas,
--      então a ligação arquivada deixa de valer e pode ser refeita.
--   2. organization_members ganha arquivado_em e os três ajudantes de RLS
--      (is_member_of, has_role, has_any_role) passam a exigir arquivado_em IS NULL:
--      o acesso é cortado na hora e a linha fica para a trilha.
--   3. organization_invites ganha arquivado_em; convite arquivado deixa de valer.
--
-- Nenhuma policy de DELETE muda: quem já podia excluir continua mandando DELETE e o
-- gatilho troca por arquivamento, exatamente como nas outras dezessete.

-- 1. Colunas -----------------------------------------------------------------------------------
ALTER TABLE public.dam_collection_assets ADD COLUMN IF NOT EXISTS arquivado_em timestamptz;
ALTER TABLE public.dam_collection_assets ADD COLUMN IF NOT EXISTS arquivado_por uuid;
ALTER TABLE public.integration_technique_map ADD COLUMN IF NOT EXISTS arquivado_em timestamptz;
ALTER TABLE public.integration_technique_map ADD COLUMN IF NOT EXISTS arquivado_por uuid;
ALTER TABLE public.organization_members ADD COLUMN IF NOT EXISTS arquivado_em timestamptz;
ALTER TABLE public.organization_members ADD COLUMN IF NOT EXISTS arquivado_por uuid;
ALTER TABLE public.organization_invites ADD COLUMN IF NOT EXISTS arquivado_em timestamptz;
ALTER TABLE public.organization_invites ADD COLUMN IF NOT EXISTS arquivado_por uuid;

-- 2. Chave do par só vale entre as linhas não arquivadas ----------------------------------------
ALTER TABLE public.dam_collection_assets
  DROP CONSTRAINT IF EXISTS dam_collection_assets_pkey;
CREATE UNIQUE INDEX IF NOT EXISTS uq_dam_collection_assets_vivo
  ON public.dam_collection_assets (collection_id, asset_id) WHERE arquivado_em IS NULL;

ALTER TABLE public.integration_technique_map
  DROP CONSTRAINT IF EXISTS integration_technique_map_pkey;
CREATE UNIQUE INDEX IF NOT EXISTS uq_integration_technique_map_vivo
  ON public.integration_technique_map (promo_technique) WHERE arquivado_em IS NULL;

-- As duas tabelas com coluna própria guardam a chave em CONSTRAINT, que valeria
-- também para a linha arquivada e impediria reconvidar/religar a mesma pessoa.
ALTER TABLE public.organization_members
  DROP CONSTRAINT IF EXISTS organization_members_organization_id_user_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS uq_organization_members_vivo
  ON public.organization_members (organization_id, user_id) WHERE arquivado_em IS NULL;

ALTER TABLE public.organization_invites
  DROP CONSTRAINT IF EXISTS organization_invites_organization_id_email_key;
CREATE UNIQUE INDEX IF NOT EXISTS uq_organization_invites_vivo
  ON public.organization_invites (organization_id, email) WHERE arquivado_em IS NULL;

-- add_creator_as_owner() fazia ON CONFLICT (organization_id, user_id), que exigia a
-- constraint removida acima e passaria a falhar toda criação de organização.
CREATE OR REPLACE FUNCTION public.add_creator_as_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.organization_members
     WHERE organization_id = NEW.id AND user_id = NEW.created_by
  ) THEN
    INSERT INTO public.organization_members (organization_id, user_id, role, invited_by)
    VALUES (NEW.id, NEW.created_by, 'owner', NEW.created_by);
  END IF;
  RETURN NEW;
END;
$function$;

-- 3. Acesso cortado na hora, linha guardada -----------------------------------------------------
-- Recria os três ajudantes com a mesma assinatura; o corpo é o de
-- 20260513184438_39508a12 com a condição de não arquivado.
CREATE OR REPLACE FUNCTION public.is_member_of(_user_id uuid, _org_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.organization_members
    WHERE user_id = _user_id AND organization_id = _org_id AND arquivado_em IS NULL);
$function$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _org_id uuid, _role public.app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.organization_members
    WHERE user_id = _user_id AND organization_id = _org_id AND role = _role
      AND arquivado_em IS NULL);
$function$;

CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid, _org_id uuid, _roles public.app_role[])
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.organization_members
    WHERE user_id = _user_id AND organization_id = _org_id AND role = ANY(_roles)
      AND arquivado_em IS NULL);
$function$;

REVOKE EXECUTE ON FUNCTION public.is_member_of(uuid, uuid) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_member_of(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_any_role(uuid, uuid, public.app_role[]) TO authenticated;

-- 4. O gatilho aprende as quatro ----------------------------------------------------------------
-- Mesma função do E144, só com os casos novos. Reaproveita o que já existe e não
-- mexe no comportamento das dezessete anteriores.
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
    WHEN 'dam_collection_assets' THEN
      UPDATE public.dam_collection_assets
         SET arquivado_em = now(), arquivado_por = auth.uid()
       WHERE collection_id = OLD.collection_id AND asset_id = OLD.asset_id
         AND arquivado_em IS NULL;
    WHEN 'integration_technique_map' THEN
      UPDATE public.integration_technique_map
         SET arquivado_em = now(), arquivado_por = auth.uid()
       WHERE promo_technique = OLD.promo_technique AND arquivado_em IS NULL;
    WHEN 'organization_members' THEN
      -- Último dono não sai: a organização ficaria sem ninguém que a administre.
      IF OLD.role = 'owner' AND NOT EXISTS (
        SELECT 1 FROM public.organization_members
         WHERE organization_id = OLD.organization_id AND role = 'owner'
           AND arquivado_em IS NULL AND id <> OLD.id
      ) THEN
        RAISE EXCEPTION 'nao_arquiva_ultimo_dono'
          USING HINT = 'Promova outra pessoa a dono antes de remover esta.';
      END IF;
      UPDATE public.organization_members
         SET arquivado_em = now(), arquivado_por = auth.uid()
       WHERE id = OLD.id AND arquivado_em IS NULL;
    WHEN 'organization_invites' THEN
      UPDATE public.organization_invites
         SET arquivado_em = now(), arquivado_por = auth.uid()
       WHERE id = OLD.id AND arquivado_em IS NULL;
    ELSE
      EXECUTE format(
        'UPDATE public.%I SET archived_at = now(), archived_by = auth.uid()
          WHERE id = $1 AND archived_at IS NULL', TG_TABLE_NAME) USING OLD.id;
  END CASE;

  -- O que a exclusão desligava em cascata continua sendo desligado.
  IF TG_TABLE_NAME = 'mockup_drafts' THEN
    UPDATE public.approval_tokens SET expires_at = now()
     WHERE mockup_id = OLD.id AND status = 'pending' AND expires_at > now();
  ELSIF TG_TABLE_NAME = 'clients' THEN
    UPDATE public.brand_share_tokens t SET revoked_at = now()
      FROM public.brand_guidelines g
     WHERE g.id = t.brand_guideline_id AND g.client_id = OLD.id AND t.revoked_at IS NULL;
  ELSIF TG_TABLE_NAME = 'audit_alert_rules' THEN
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

-- 5. Ligar o gatilho nas quatro ----------------------------------------------------------------
DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY[
    'dam_collection_assets', 'integration_technique_map',
    'organization_members', 'organization_invites'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.%I', _t);
    EXECUTE format(
      'CREATE TRIGGER trg_aa_arquivar_no_lugar_de_excluir BEFORE DELETE ON public.%I
         FOR EACH ROW WHEN (current_user IN (''authenticated'', ''anon''))
         EXECUTE FUNCTION public.tg_arquivar_no_lugar_de_excluir()', _t);
  END LOOP;
END $$;

-- 6. Arquivado sai das listas (members e invites não tinham a policy restritiva) -----------------
-- organization_members nunca teve policy de DELETE: o botão "Remover membro" da tela
-- (src/hooks/use-organization.ts:47) é barrado pelo RLS. Sem a permissão abaixo o gatilho
-- desta tabela nunca rodaria; o dono passa a poder remover, e remover arquiva.
DROP POLICY IF EXISTS "Owners can remove members" ON public.organization_members;
CREATE POLICY "Owners can remove members" ON public.organization_members
  FOR DELETE TO authenticated
  USING (has_role((SELECT auth.uid()), organization_id, 'owner'::app_role));

DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.organization_members;
CREATE POLICY "Arquivado fica fora das listas" ON public.organization_members AS RESTRICTIVE
  FOR SELECT TO authenticated USING (arquivado_em IS NULL);

-- A restritiva sozinha zera a tabela: restritiva só vale junto de uma permissiva, e
-- members nunca teve SELECT. Sem esta, ninguém enxergaria a própria equipe.
DROP POLICY IF EXISTS "Members can view org members" ON public.organization_members;
CREATE POLICY "Members can view org members" ON public.organization_members
  FOR SELECT TO authenticated
  USING (is_member_of((SELECT auth.uid()), organization_id));

DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.organization_invites;
CREATE POLICY "Arquivado fica fora das listas" ON public.organization_invites AS RESTRICTIVE
  FOR SELECT TO authenticated USING (arquivado_em IS NULL);

DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.dam_collection_assets;
CREATE POLICY "Arquivado fica fora das listas" ON public.dam_collection_assets AS RESTRICTIVE
  FOR SELECT TO authenticated USING (arquivado_em IS NULL);

DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.integration_technique_map;
CREATE POLICY "Arquivado fica fora das listas" ON public.integration_technique_map AS RESTRICTIVE
  FOR SELECT TO authenticated USING (arquivado_em IS NULL);
