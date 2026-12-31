-- Ensaio da volta da 20270109100000 (contas de papel) - banco descartavel.
do $$
declare v_vivas int; v_arquivadas int; v_pol int;
begin
  -- estado da ida: tres linhas vivas criadas pela migration de contas de papel
  select count(*) filter (where arquivado_em is null), count(*) filter (where arquivado_em is not null)
    into v_vivas, v_arquivadas
    from public.organization_members where organization_id = '00000000-0000-0000-0000-0000000000f1';
  raise notice 'antes da volta: % vivas, % arquivadas', v_vivas, v_arquivadas;
  if v_vivas <> 3 then raise exception 'preparo nao deixou as tres linhas vivas (achou %)', v_vivas; end if;
end $$;

\i /home/joaquim_ataides/projetos/_worktrees/Promo_Design_V2/papeis3/supabase/rollbacks/20270109100000_contas_de_papel_na_demo_volta.sql

do $$
declare v_vivas int; v_arquivadas int; v_pol int; v_titular int;
begin
  select count(*) filter (where arquivado_em is null), count(*) filter (where arquivado_em is not null)
    into v_vivas, v_arquivadas
    from public.organization_members where organization_id = '00000000-0000-0000-0000-0000000000f1';
  raise notice 'depois da volta: % vivas, % arquivadas', v_vivas, v_arquivadas;
  if v_vivas <> 0 or v_arquivadas <> 3 then raise exception 'volta nao arquivou as tres (vivas=%, arquivadas=%)', v_vivas, v_arquivadas; end if;
  select count(*) into v_titular from auth.users where email like 'papeis.%@promo-design.invalid';
  if v_titular <> 3 then raise exception 'volta apagou conta: % contas', v_titular; end if;
  select count(*) into v_pol from pg_policies
   where schemaname = 'public' and tablename = 'organization_members' and policyname = 'Members can view org members';
  if v_pol <> 1 then raise exception 'policy de membros sumiu'; end if;
  select count(*) into v_pol from pg_policies
   where schemaname = 'public' and tablename = 'organization_invites' and policyname = 'Convidado ve o proprio convite';
  if v_pol <> 0 then raise exception 'policy do convite continuou'; end if;
  raise notice 'volta E085: ok - 3 arquivadas, 3 contas intactas, policy de membros de volta, policy do convite fora';
end $$;