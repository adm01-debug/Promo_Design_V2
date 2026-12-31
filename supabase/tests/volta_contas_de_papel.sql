-- Volta da migration 20270109100000 (contas de papel na demo).
--
-- Apaga SO as tres linhas de `organization_members` dos e-mails de papel.
-- Nao apaga usuario, nao apaga dado de outro membro e nao toca em auth.users:
-- as contas continuam existindo, apenas sem papel na organizacao. Para
-- desfazer o bloqueio antigo das contas smoke, olhe
-- ECOSSISTEMA-COORDENACAO/SEGURANCA/fecha-portas-2026-12-31.jsonl.
delete from public.organization_members m
 using auth.users u, public.organizations o
 where m.user_id = u.id
   and o.id = m.organization_id
   and o.slug = 'promo-design-demo'
   and lower(u.email) in (
     'papeis.designer@promo-design.invalid',
     'papeis.approver@promo-design.invalid',
     'papeis.viewer@promo-design.invalid'
   );