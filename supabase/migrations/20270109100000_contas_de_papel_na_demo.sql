-- =============================================================================
-- E085: contas de papel (designer, aprovador, visualizador) na organizacao de
-- demonstracao, para provar que cada papel ve so o que deve.
--
-- POR QUE EXISTE
--   A E085 (e as etapas E603, E343, E638, E644, E547, que dependem dela) nao
--   saiam do papel porque nao havia conta com papel diferente de admin/owner
--   na organizacao "Promo Design Demo". As contas de teste antigas
--   (`smoke+...@gmail.com`) foram bloqueadas em 31/12/2026 por ordem do dono
--   (ECOSSISTEMA-COORDENACAO/SEGURANCA/cadastro-aberto-e-contas-externas-2026-12-31.md),
--   e a regra que sobrou e: conta de teste na producao so com e-mail que
--   ninguem pode receber (`.invalid`) e sem papel de administrador.
--
-- O QUE ESTA MIGRATION FAZ
--   Vincula tres usuarios JA criados pela API de administracao do Supabase ao
--   papel que lhes cabe na organizacao de demonstracao:
--     papeis.designer@promo-design.invalid   -> designer
--     papeis.approver@promo-design.invalid   -> approver
--     papeis.viewer@promo-design.invalid     -> viewer
--   Nenhum deles recebe owner/admin: o papel e o objeto do teste.
--
-- O QUE NAO FAZ (e por que)
--   * NAO cria usuario: criar conta nao e DDL, e senha nao mora em migration.
--     A criacao e ato de administrador pela API (`/auth/v1/admin/users`),
--     com `email_confirm: true` e senha aleatoria descartada.
--   * NAO mexe em `auth.users`, nas contas bloqueadas nem em qualquer outro
--     membro: `WHERE NOT EXISTS` impede sobrescrever papel de quem ja
--     esta la (inclusive se um dia alguem der papel de admin a uma dessas
--     contas, esta migration nao "desfaz").
--   * NAO liga cadastro livre: o signup segue fechado.
--
-- VOLTA (desfazer): apagar as tres linhas de `organization_members` destes
--   e-mails. Nao apaga usuario nem dado de nenhum outro membro. Ver
--   `supabase/tests/volta_contas_de_papel.sql`.
-- =============================================================================

insert into public.organization_members (organization_id, user_id, role)
select o.id, u.id, v.papel::public.app_role
  from (values
          ('papeis.designer@promo-design.invalid', 'designer'),
          ('papeis.approver@promo-design.invalid', 'approver'),
          ('papeis.viewer@promo-design.invalid',   'viewer')
       ) as v(email, papel)
  join auth.users u on lower(u.email) = v.email
  join public.organizations o on o.slug = 'promo-design-demo'
where not exists (
        select 1
          from public.organization_members m
         where m.organization_id = o.id
           and m.user_id = u.id
       );

-- A conta com papel precisa enxergar o PROPRIO papel: o OrganizationContext
-- (src/contexts/OrganizationContext.tsx:71-83) lista as linhas de
-- organization_members do usuario para escolher a organizacao. A policy de SELECT
-- usa is_member_of(auth.uid(), organization_id); trocar a permissiva da tabela
-- pelo que vale para a linha lida resolve sem mexer na funcao compartilhada.
DROP POLICY IF EXISTS "Members can view org members" ON public.organization_members;
CREATE POLICY "Members can view org members" ON public.organization_members
  FOR SELECT TO authenticated
  USING (
    is_member_of((SELECT auth.uid()), organization_id)
    OR (user_id = (SELECT auth.uid()) AND arquivado_em IS NULL)
  );

-- Mesmo ciclo no convite (src/pages/Dashboard.tsx:329 -> use-invites.ts:123):
-- accept_organization_invite() procura o convite pelo token
-- e e SECURITY DEFINER, mas o FOR UPDATE exige SELECT pela policy. A restritiva
-- "Arquivado fica fora das listas" (20261231235000:227) nao tem permissiva que a
-- acompanhe em organization_invites, entao hoje o FOR UPDATE le zero linhas e o
-- aceite cai sempre em "Convite invalido ou expirado". A permissiva abaixo libera
-- so a linha do proprio e-mail, no token apresentado.
DROP POLICY IF EXISTS "Convidado ve o proprio convite" ON public.organization_invites;
CREATE POLICY "Convidado ve o proprio convite" ON public.organization_invites
  FOR SELECT TO authenticated
  USING (
    accepted_at IS NULL
    AND expires_at > now()
    AND lower(email) = lower((SELECT u.email FROM auth.users u WHERE u.id = (SELECT auth.uid())))
  );
