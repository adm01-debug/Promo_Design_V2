-- Volta da 20270109100000_contas_de_papel_na_demo.sql.
--
-- Desfaz SO o que esta migration fez:
--   1. tira das listas as tres linhas de `organization_members` que ela criou
--      (designer, approver, viewer) na organizacao promo-design-demo,
--      arquivando-as (arquivado_em/arquivado_por) em vez de apagar;
--   2. devolve a policy "Members can view org members" a definicao anterior
--      (20261231235000) e retira a policy "Convidado ve o proprio convite",
--      que so existia nesta migration.
--
-- Nada e apagado: as contas continuam existindo, apenas sem papel na
-- organizacao. A permissiva "Invitee can view own pending invite"
-- (20261227210000) e as restritivas "Arquivado fica fora das listas"
-- (20261231235000) nao sao tocadas.
begin;

update public.organization_members m
   set arquivado_em = now(),
       arquivado_por = null
  from auth.users u, public.organizations o
 where m.user_id = u.id
   and o.id = m.organization_id
   and o.slug = 'promo-design-demo'
   and lower(u.email) in (
     'papeis.designer@promo-design.invalid',
     'papeis.approver@promo-design.invalid',
     'papeis.viewer@promo-design.invalid'
   )
   and m.arquivado_em is null;

drop policy if exists "Members can view org members" on public.organization_members;
create policy "Members can view org members" on public.organization_members
  for select to authenticated
  using (is_member_of((select auth.uid()), organization_id));

drop policy if exists "Convidado ve o proprio convite" on public.organization_invites;

commit;
