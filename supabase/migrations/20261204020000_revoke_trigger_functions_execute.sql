-- SECURITY DEFINER expostas: fecha as trigger functions que ficaram fora do hardening de
-- 20261128140000. `record_audit_event` nasceu depois (20261203213000) e
-- `fn_magic_up_job_para_historico` (20261203150000) tambem foi criada sem revoke.
--
-- Trigger function nunca e chamada por RPC: o PostgREST so expoe funcoes que retornam
-- conjunto/tabela e nao sao de trigger; o grant so amplia a superficie de ataque se um dia a
-- funcao mudar de assinatura ou o PostgREST mudar a regra. O trigger continua funcionando com o
-- contexto do owner da tabela, entao perder anon/authenticated nao muda comportamento.
--
-- A varredura e generica (RETURNS trigger) de proposito: qualquer trigger function SECDEF nova
-- entra na regra sem precisar de outra migration. As verificacoes no fim abortam o apply se
-- algum helper usado por policy perder o grant - isso quebraria RLS com 42501.

do $fix$
declare
  r record;
  v_qtd int := 0;
begin
  for r in
    select p.oid::regprocedure as sig
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prosecdef
       and p.prorettype = 'trigger'::regtype
  loop
    execute format('revoke execute on function %s from public', r.sig);
    execute format('revoke execute on function %s from anon', r.sig);
    execute format('revoke execute on function %s from authenticated', r.sig);
    execute format('grant execute on function %s to service_role', r.sig);
    v_qtd := v_qtd + 1;
  end loop;
  raise notice 'trigger functions SECDEF endurecidas: %', v_qtd;
end
$fix$;

do $verif$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as sig, p.proname
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prosecdef
       and p.prorettype = 'trigger'::regtype
       and (has_function_privilege('anon', p.oid, 'EXECUTE')
         or has_function_privilege('authenticated', p.oid, 'EXECUTE'))
  loop
    raise exception 'trigger function % ainda executavel por anon/authenticated', r.sig;
  end loop;

  -- helpers usados por policy NAO podem perder authenticated, senao a policy quebra com 42501.
  -- Em producao eles nao tem anon de proposito (anon nao le nada por policy) e o hardening de
  -- 20261128140000 deixou esse grant para authenticated.
  if not has_function_privilege('authenticated', 'public.has_role(uuid, uuid, app_role)', 'EXECUTE') then
    raise exception 'has_role enum perdeu authenticated e vai quebrar policy';
  end if;
  if not has_function_privilege('authenticated', 'public.is_member_of(uuid, uuid)', 'EXECUTE') then
    raise exception 'is_member_of perdeu authenticated e vai quebrar policy';
  end if;
  if not has_function_privilege('authenticated', 'public.has_any_role(uuid, uuid, app_role[])', 'EXECUTE') then
    raise exception 'has_any_role perdeu authenticated e vai quebrar policy';
  end if;
end
$verif$;