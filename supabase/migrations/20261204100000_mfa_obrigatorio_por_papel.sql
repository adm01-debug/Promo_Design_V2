-- MFA obrigatorio por papel (ADR 0006 / enterprise-audit secao 4.4).
-- organizations.mfa_required_roles: papeis cuja sessao precisa estar em AAL2.
-- is_mfa_authenticated() existia mas nenhuma policy a usava; a partir daqui
-- as policies de escrita das tabelas sensiveis passam a exigir AAL2 de quem
-- tem papel listado.
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS mfa_required_roles public.app_role[] NOT NULL DEFAULT '{}';

COMMENT ON COLUMN public.organizations.mfa_required_roles IS
  'Papeis cuja sessao precisa estar em AAL2 (MFA verificado). Vazio = MFA opcional para todos.';

-- Helper: a sessao atual satisfaz a policy de MFA da organizacao informada?
-- SECURITY INVOKER de proposito: so le organization_members/organizations via
-- RLS do proprio usuario, e is_mfa_authenticated() le o JWT.
CREATE OR REPLACE FUNCTION public.mfa_policy_satisfied(_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT
    -- sem exigencia de MFA na org -> liberado
    NOT EXISTS (
      SELECT 1 FROM public.organizations o
       WHERE o.id = _org_id
         AND cardinality(o.mfa_required_roles) > 0
    )
    OR
    -- exigencia de MFA na org -> ou o usuario nao tem papel exigido, ou esta em AAL2
    public.is_mfa_authenticated()
    OR NOT EXISTS (
      SELECT 1
        FROM public.organization_members m
        JOIN public.organizations o ON o.id = m.organization_id
       WHERE m.organization_id = _org_id
         AND m.user_id = auth.uid()
         AND m.role = ANY (o.mfa_required_roles)
    );
$$;

REVOKE ALL ON FUNCTION public.mfa_policy_satisfied(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mfa_policy_satisfied(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- Policies de escrita: exigem AAL2 quando o papel do usuario esta em
-- organizations.mfa_required_roles. `mfa_policy_satisfied` e no-op (true)
-- para org sem exigencia, entao o comportamento atual nao muda ate alguem
-- configurar a politica na tela Organizacao -> Seguranca.
--
-- `catalog_products` nao entra: a policy e por dono (auth.uid() = user_id),
-- nao por organizacao, e nao ha organization_id confiavel na linha.
-- ---------------------------------------------------------------------------
ALTER POLICY "Owners and admins can delete assets" ON public.assets
  USING (public.has_any_role(auth.uid(), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role]) AND public.mfa_policy_satisfied(organization_id));

ALTER POLICY "Designers+ can create assets" ON public.assets
  WITH CHECK (public.has_any_role(auth.uid(), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]) AND public.mfa_policy_satisfied(organization_id));

ALTER POLICY "Designers+ can update assets" ON public.assets
  USING (public.has_any_role(auth.uid(), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]) AND public.mfa_policy_satisfied(organization_id))
  WITH CHECK (public.has_any_role(auth.uid(), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]) AND public.mfa_policy_satisfied(organization_id));

ALTER POLICY "Owners and admins can delete brand guidelines" ON public.brand_guidelines
  USING (public.has_any_role(auth.uid(), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role]) AND public.mfa_policy_satisfied(organization_id));

ALTER POLICY "Designers+ can create brand guidelines" ON public.brand_guidelines
  WITH CHECK (public.has_any_role(auth.uid(), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]) AND public.mfa_policy_satisfied(organization_id));

ALTER POLICY "Designers+ can update brand guidelines" ON public.brand_guidelines
  USING (public.has_any_role(auth.uid(), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]) AND public.mfa_policy_satisfied(organization_id))
  WITH CHECK (public.has_any_role(auth.uid(), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]) AND public.mfa_policy_satisfied(organization_id));

ALTER POLICY "Org admins+ can delete service orders" ON public.service_orders
  USING (public.has_any_role(auth.uid(), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role]) AND public.mfa_policy_satisfied(organization_id));

ALTER POLICY "Org designers+ can create service orders" ON public.service_orders
  WITH CHECK (public.has_any_role(auth.uid(), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]) AND public.mfa_policy_satisfied(organization_id));

ALTER POLICY "Org designers+ can update service orders" ON public.service_orders
  USING (public.has_any_role(auth.uid(), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]) AND public.mfa_policy_satisfied(organization_id))
  WITH CHECK (public.has_any_role(auth.uid(), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]) AND public.mfa_policy_satisfied(organization_id));

ALTER POLICY "Users can update their own service orders" ON public.service_orders
  USING ((auth.uid() = user_id) AND public.mfa_policy_satisfied(organization_id))
  WITH CHECK ((auth.uid() = user_id) AND (organization_id IS NOT NULL) AND public.is_member_of(auth.uid(), organization_id) AND public.mfa_policy_satisfied(organization_id));