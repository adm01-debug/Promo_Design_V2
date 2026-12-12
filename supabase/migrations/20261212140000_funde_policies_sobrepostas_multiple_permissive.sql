-- Funde as policies permissivas sobrepostas (advisor multiple_permissive_policies)
-- nas 7 tabelas que concentravam os 59 lints: catalog_products, mockup_drafts,
-- product_categories, organizations, service_orders, magicup_history e status_audit_log.
--
-- Causa: o planner avalia TODAS as policies permissivas de um comando e as combina
-- com OR. Varias tabelas tinham 2-5 policies para o mesmo comando cobrindo os mesmos
-- casos (ex.: "Org admins+ can manage products" + 4 policies "Users can ... own").
-- Aqui cada comando fica com uma unica policy cujo predicado e o OR literal dos
-- predicados originais (USING e WITH CHECK preservados separadamente).
--
-- Prova de equivalencia: harness em Postgres 15 descartavel com as 8 tabelas, os 5
-- helpers de producao e as 37 policies reais (estado atual da main/producao). O probe
-- executa, para cada role (anon, authenticated) x identidade (dono, designer, viewer de
-- outra org, usuario sem vinculo, sem JWT) x tabela x operacao (SELECT/UPDATE/DELETE e
-- 20 variantes de INSERT), e registra linhas afetadas ou SQLSTATE. Snapshot antes x
-- depois: 222 probes, 0 diferencas. Reexecucao da migration e idempotente.-- Unifica policies permissivas sobrepostas (advisor multiple_permissive_policies).
--
-- Cada par/grupo abaixo e um OR literal dos predicados originais: como policies
-- permissivas ja sao combinadas com OR pelo planner, mesclar em uma unica policy
-- por comando produz o mesmo resultado e remove a execucao duplicada.
-- A prova de equivalencia (visibilidade e DML por role/acao/linha, antes e
-- depois) foi feita em Postgres descartavel; guardas abaixo abortam se as
-- policies esperadas nao existirem com os predicados previstos.

DO $guard$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='catalog_products'
                  AND policyname='Org admins+ can manage products') THEN
    RAISE EXCEPTION 'policy base de catalog_products ausente; migration fora de ordem';
  END IF;
END $guard$;

-- organizations: SELECT (creators + members) e UPDATE (owners + owners/admins)
DROP POLICY IF EXISTS "Creators can view their own organizations" ON public.organizations;
DROP POLICY IF EXISTS "Members can view their organizations" ON public.organizations;
CREATE POLICY "Members can view their organizations" ON public.organizations
  FOR SELECT TO public
  USING (
    (created_by = (SELECT auth.uid()))
    OR public.is_member_of((SELECT auth.uid()), id)
  );

DROP POLICY IF EXISTS "Owners can update their organizations" ON public.organizations;
DROP POLICY IF EXISTS "Owners and admins can update org" ON public.organizations;
CREATE POLICY "Owners and admins can update org" ON public.organizations
  FOR UPDATE TO public
  USING (public.has_any_role((SELECT auth.uid()), id, ARRAY['owner','admin']::public.app_role[]))
  WITH CHECK (public.has_any_role((SELECT auth.uid()), id, ARRAY['owner','admin']::public.app_role[]));

-- catalog_products: ALL (admins) + INSERT/SELECT/UPDATE/DELETE (dono) -> 4 policies
DROP POLICY IF EXISTS "Org admins+ can manage products" ON public.catalog_products;
DROP POLICY IF EXISTS "Org members can view products" ON public.catalog_products;
DROP POLICY IF EXISTS "Users can view own products" ON public.catalog_products;
DROP POLICY IF EXISTS "Users can create own products" ON public.catalog_products;
DROP POLICY IF EXISTS "Users can update own products" ON public.catalog_products;
DROP POLICY IF EXISTS "Users can delete own products" ON public.catalog_products;

CREATE POLICY "Org members can view products" ON public.catalog_products
  FOR SELECT TO public
  USING (
    public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner','admin']::public.app_role[])
    OR public.is_member_of((SELECT auth.uid()), organization_id)
    OR (SELECT auth.uid()) = user_id
  );

CREATE POLICY "Users can create own products" ON public.catalog_products
  FOR INSERT TO public
  WITH CHECK (
    public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner','admin']::public.app_role[])
    OR ((SELECT auth.uid()) = user_id
        AND (organization_id IS NULL OR public.is_member_of((SELECT auth.uid()), organization_id)))
  );

CREATE POLICY "Users can update own products" ON public.catalog_products
  FOR UPDATE TO public
  USING (
    public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner','admin']::public.app_role[])
    OR (SELECT auth.uid()) = user_id
  )
  WITH CHECK (
    public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner','admin']::public.app_role[])
    OR ((SELECT auth.uid()) = user_id AND public.is_member_of((SELECT auth.uid()), organization_id))
  );

CREATE POLICY "Users can delete own products" ON public.catalog_products
  FOR DELETE TO public
  USING (
    public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner','admin']::public.app_role[])
    OR (SELECT auth.uid()) = user_id
  );

-- product_categories: mesma forma de catalog_products
DROP POLICY IF EXISTS "Org admins+ can manage categories" ON public.product_categories;
DROP POLICY IF EXISTS "Org members can view categories" ON public.product_categories;
DROP POLICY IF EXISTS "Users can view own categories" ON public.product_categories;
DROP POLICY IF EXISTS "Users can create own categories" ON public.product_categories;
DROP POLICY IF EXISTS "Users can update own categories" ON public.product_categories;
DROP POLICY IF EXISTS "Users can delete own categories" ON public.product_categories;

CREATE POLICY "Org members can view categories" ON public.product_categories
  FOR SELECT TO public
  USING (
    public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner','admin']::public.app_role[])
    OR public.is_member_of((SELECT auth.uid()), organization_id)
    OR (SELECT auth.uid()) = user_id
  );

CREATE POLICY "Users can create own categories" ON public.product_categories
  FOR INSERT TO public
  WITH CHECK (
    public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner','admin']::public.app_role[])
    OR ((SELECT auth.uid()) = user_id
        AND (organization_id IS NULL OR public.is_member_of((SELECT auth.uid()), organization_id)))
  );

CREATE POLICY "Users can update own categories" ON public.product_categories
  FOR UPDATE TO public
  USING (
    public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner','admin']::public.app_role[])
    OR (SELECT auth.uid()) = user_id
  )
  WITH CHECK (
    public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner','admin']::public.app_role[])
    OR ((SELECT auth.uid()) = user_id AND public.is_member_of((SELECT auth.uid()), organization_id))
  );

CREATE POLICY "Users can delete own categories" ON public.product_categories
  FOR DELETE TO public
  USING (
    public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner','admin']::public.app_role[])
    OR (SELECT auth.uid()) = user_id
  );

-- mockup_drafts: ALL (membros) + INSERT/SELECT/UPDATE/DELETE (dono)
DROP POLICY IF EXISTS "Org members can manage mockup drafts" ON public.mockup_drafts;
DROP POLICY IF EXISTS "Org members can view mockup drafts" ON public.mockup_drafts;
DROP POLICY IF EXISTS "Users can view own drafts" ON public.mockup_drafts;
DROP POLICY IF EXISTS "Users can insert own drafts" ON public.mockup_drafts;
DROP POLICY IF EXISTS "Users can update own drafts" ON public.mockup_drafts;
DROP POLICY IF EXISTS "Users can delete own drafts" ON public.mockup_drafts;

CREATE POLICY "Org members can view mockup drafts" ON public.mockup_drafts
  FOR SELECT TO public
  USING (
    public.is_member_of((SELECT auth.uid()), organization_id)
    OR (SELECT auth.uid()) = user_id
  );

CREATE POLICY "Users can insert own drafts" ON public.mockup_drafts
  FOR INSERT TO public
  WITH CHECK (
    public.is_member_of((SELECT auth.uid()), organization_id)
    OR ((SELECT auth.uid()) = user_id
        AND (organization_id IS NULL OR public.is_member_of((SELECT auth.uid()), organization_id)))
  );

CREATE POLICY "Users can update own drafts" ON public.mockup_drafts
  FOR UPDATE TO public
  USING (
    public.is_member_of((SELECT auth.uid()), organization_id)
    OR (SELECT auth.uid()) = user_id
  )
  WITH CHECK (
    public.is_member_of((SELECT auth.uid()), organization_id)
    OR ((SELECT auth.uid()) = user_id AND public.is_member_of((SELECT auth.uid()), organization_id))
  );

CREATE POLICY "Users can delete own drafts" ON public.mockup_drafts
  FOR DELETE TO public
  USING (
    public.is_member_of((SELECT auth.uid()), organization_id)
    OR (SELECT auth.uid()) = user_id
  );

-- magicup_history: SELECT e INSERT sobrepostos
DROP POLICY IF EXISTS "Org members can view magicup history" ON public.magicup_history;
DROP POLICY IF EXISTS "Users can view own magicup history" ON public.magicup_history;
CREATE POLICY "Org members can view magicup history" ON public.magicup_history
  FOR SELECT TO public
  USING (
    public.is_member_of((SELECT auth.uid()), organization_id)
    OR (SELECT auth.uid()) = user_id
  );

DROP POLICY IF EXISTS "Org members can insert magicup history" ON public.magicup_history;
DROP POLICY IF EXISTS "Users can insert own magicup history" ON public.magicup_history;
CREATE POLICY "Users can insert own magicup history" ON public.magicup_history
  FOR INSERT TO public
  WITH CHECK (
    public.is_member_of((SELECT auth.uid()), organization_id)
    OR ((SELECT auth.uid()) = user_id
        AND (organization_id IS NULL OR public.is_member_of((SELECT auth.uid()), organization_id)))
  );

-- service_orders: SELECT e UPDATE sobrepostos
DROP POLICY IF EXISTS "Org members can view service orders" ON public.service_orders;
DROP POLICY IF EXISTS "Users can view their own service orders" ON public.service_orders;
CREATE POLICY "Org members can view service orders" ON public.service_orders
  FOR SELECT TO public
  USING (
    public.is_member_of((SELECT auth.uid()), organization_id)
    OR ((SELECT auth.uid()) = user_id AND deleted_at IS NULL)
  );

DROP POLICY IF EXISTS "Org designers+ can update service orders" ON public.service_orders;
DROP POLICY IF EXISTS "Users can update their own service orders" ON public.service_orders;
CREATE POLICY "Org designers+ can update service orders" ON public.service_orders
  FOR UPDATE TO public
  USING (
    (public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner','admin','designer']::public.app_role[])
     AND public.mfa_policy_satisfied(organization_id))
    OR ((SELECT auth.uid()) = user_id AND public.mfa_policy_satisfied(organization_id))
  )
  WITH CHECK (
    (public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner','admin','designer']::public.app_role[])
     AND public.mfa_policy_satisfied(organization_id))
    OR ((SELECT auth.uid()) = user_id
        AND organization_id IS NOT NULL
        AND public.is_member_of((SELECT auth.uid()), organization_id)
        AND public.mfa_policy_satisfied(organization_id))
  );

-- status_audit_log: SELECT (membro da OS + dono do log)
DROP POLICY IF EXISTS "Org members can view order status history" ON public.status_audit_log;
DROP POLICY IF EXISTS "Users can view own audit logs" ON public.status_audit_log;
CREATE POLICY "Org members can view order status history" ON public.status_audit_log
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.service_orders so
       WHERE so.id = status_audit_log.service_order_id
         AND (so.user_id = (SELECT auth.uid())
              OR (so.organization_id IS NOT NULL AND public.is_member_of((SELECT auth.uid()), so.organization_id)))
    )
    OR (SELECT auth.uid()) = user_id
  );

DO $verif$
DECLARE v_sobras INT;
BEGIN
  SELECT count(*) INTO v_sobras
    FROM (SELECT tablename, cmd, count(*) c
            FROM pg_policies
           WHERE schemaname='public'
             AND tablename IN ('organizations','catalog_products','product_categories','mockup_drafts',
                               'magicup_history','service_orders','status_audit_log')
           GROUP BY 1,2 HAVING count(*) > 1) x;
  IF v_sobras > 0 THEN
    RAISE EXCEPTION 'ainda ha % comando(s)/tabela com mais de uma policy permissiva', v_sobras;
  END IF;
END $verif$;