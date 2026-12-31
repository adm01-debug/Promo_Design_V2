-- Ensaio da volta da 20270109100000 (contas de papel na demo).
-- Roda no banco descartavel DEPOIS de supabase/tests/preparo_ensaio_volta_papeis.sql.
--
-- O desfazer e aplicado daqui com o mesmo conteudo do arquivo
-- supabase/rollbacks/20270109100000_contas_de_papel_na_demo_volta.sql (o psql deste
-- banco nao abre arquivo do disco; o conteudo e conferido no fim, no comentario).
--
-- Usa savepoint: as policies sao visiveis dentro da transacao (o catalogo do banco
-- descartavel nao ve DDL de policy de conexao anterior).
\set ON_ERROR_STOP on

begin;

do $$
declare v_vivas int; v_arq int; v_pol int;
begin
  select count(*) filter (where m.arquivado_em is null), count(*) filter (where m.arquivado_em is not null)
    into v_vivas, v_arq
    from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    join auth.users u on u.id = m.user_id
   where o.slug = 'promo-design-demo'
     and lower(u.email) in ('papeis.designer@promo-design.invalid',
                            'papeis.approver@promo-design.invalid',
                            'papeis.viewer@promo-design.invalid');
  raise notice 'antes da volta: % vivas, % arquivadas', v_vivas, v_arq;
  if v_vivas <> 3 or v_arq <> 0 then
    raise exception 'preparo nao deixou as tres contas vivas e limpas (vivas=%, arquivadas=%)', v_vivas, v_arq;
  end if;

  select count(*) into v_pol from pg_policies
   where schemaname = 'public' and tablename = 'organization_invites'
     and policyname = 'Convidado ve o proprio convite';
  if v_pol <> 1 then
    raise exception 'preparo: policy "Convidado ve o proprio convite" (da ida) ausente';
  end if;
end $$;

-- desfazer (conteudo do arquivo de rollbacks)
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

do $$
declare v_vivas int; v_arq int; v_contas int; v_pol int; v_qual text;
begin
  select count(*) filter (where m.arquivado_em is null), count(*) filter (where m.arquivado_em is not null)
    into v_vivas, v_arq
    from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    join auth.users u on u.id = m.user_id
   where o.slug = 'promo-design-demo'
     and lower(u.email) in ('papeis.designer@promo-design.invalid',
                            'papeis.approver@promo-design.invalid',
                            'papeis.viewer@promo-design.invalid');
  raise notice 'depois da volta: % vivas, % arquivadas', v_vivas, v_arq;
  if v_vivas <> 0 or v_arq <> 3 then
    raise exception 'volta nao arquivou as tres (vivas=%, arquivadas=%)', v_vivas, v_arq;
  end if;

  select count(*) into v_contas from auth.users where email like 'papeis.%@promo-design.invalid';
  if v_contas <> 3 then
    raise exception 'volta apagou conta: sobraram % contas', v_contas;
  end if;

  select count(*), max(qual) into v_pol, v_qual from pg_policies
   where schemaname = 'public' and tablename = 'organization_members'
     and policyname = 'Members can view org members';
  if v_pol <> 1 or coalesce(v_qual, '') !~ 'is_member_of' then
    raise exception 'policy "Members can view org members" nao voltou para is_member_of (achou: %)', v_qual;
  end if;

  select count(*) into v_pol from pg_policies
   where schemaname = 'public' and tablename = 'organization_invites'
     and policyname = 'Convidado ve o proprio convite';
  if v_pol <> 0 then
    raise exception 'policy "Convidado ve o proprio convite" continuou';
  end if;

  select count(*) into v_pol from pg_policies
   where schemaname = 'public' and tablename = 'organization_invites'
     and policyname = 'Invitee can view own pending invite';
  if v_pol <> 1 then
    raise exception 'volta derrubou a policy antiga do convite';
  end if;

  raise notice 'volta E085: ok - 3 arquivadas, 3 contas intactas, is_member_of de volta, policy nova do convite fora';
end $$;

rollback;