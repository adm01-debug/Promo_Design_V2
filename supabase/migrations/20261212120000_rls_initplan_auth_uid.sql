-- InitPlan nas policies: troca `auth.*()` direto por `(select auth.*())`, para o
-- Postgres avaliar o valor uma vez por consulta em vez de uma vez por linha
-- (advisor auth_rls_initplan).
--
-- Idempotente: um trecho ja reescrito aparece em pg_policies como
-- `( SELECT auth.uid() AS uid)`. Antes de envolver as chamadas soltas, o trecho
-- ja envolvido e marcado com um sentinela para nao ser envolvido de novo
-- (`regra: nao envolver o que ja esta envolvido`).
--
-- `using`/`with check` respeitam o comando: SELECT e DELETE nao aceitam
-- `with check`, INSERT nao aceita `using`.
do $plan$
declare
  r record;
  v_qual  text;
  v_check text;
  v_cl    text;
  v_n     int := 0;
begin
  for r in
    select schemaname, tablename, policyname, cmd, qual, with_check
      from pg_policies
     where schemaname = 'public'
       and (regexp_replace(coalesce(qual, ''), '\mselect\s+auth\.[a-z_]+\(\)', '', 'gi')
              ~ '\mauth\.[a-z_]+\(\)'
         or regexp_replace(coalesce(with_check, ''), '\mselect\s+auth\.[a-z_]+\(\)', '', 'gi')
              ~ '\mauth\.[a-z_]+\(\)')
     order by tablename, policyname
  loop
    v_qual := regexp_replace(coalesce(r.qual, ''), '\mselect\s+auth\.([a-z_]+)\(\)', '@@W\1@@', 'gi');
    v_qual := regexp_replace(v_qual, '\mauth\.([a-z_]+)\(\)', '(select auth.\1())', 'g');
    v_qual := regexp_replace(v_qual, '@@W([a-z_]+)@@', '(select auth.\1())', 'g');
    if r.qual is null then v_qual := null; end if;

    v_check := regexp_replace(coalesce(r.with_check, ''), '\mselect\s+auth\.([a-z_]+)\(\)', '@@W\1@@', 'gi');
    v_check := regexp_replace(v_check, '\mauth\.([a-z_]+)\(\)', '(select auth.\1())', 'g');
    v_check := regexp_replace(v_check, '@@W([a-z_]+)@@', '(select auth.\1())', 'g');
    if r.with_check is null then v_check := null; end if;

    v_cl := '';
    if r.cmd in ('SELECT', 'DELETE', 'UPDATE', 'ALL') and v_qual is not null then
      v_cl := format('using (%s)', v_qual);
    end if;
    if r.cmd in ('INSERT', 'UPDATE', 'ALL') and v_check is not null then
      v_cl := case when v_cl = '' then '' else v_cl || ' ' end
              || format('with check (%s)', v_check);
    end if;

    if v_cl <> '' then
      execute format('alter policy %I on %I.%I %s',
                     r.policyname, r.schemaname, r.tablename, v_cl);
      v_n := v_n + 1;
    end if;
  end loop;
  raise notice 'policies reescritas com InitPlan: %', v_n;
end
$plan$;

do $verif$
declare
  v_bare  int;
  v_total int;
  v_double int;
begin
  select count(*) into v_bare
    from pg_policies
   where schemaname = 'public'
     and (regexp_replace(coalesce(qual, ''), '\mselect\s+auth\.[a-z_]+\(\)', '', 'gi')
            ~ '\mauth\.[a-z_]+\(\)'
       or regexp_replace(coalesce(with_check, ''), '\mselect\s+auth\.[a-z_]+\(\)', '', 'gi')
            ~ '\mauth\.[a-z_]+\(\)');
  if v_bare > 0 then
    raise exception 'ainda existem % policies com auth.*() direto', v_bare;
  end if;

  select count(*) into v_double
    from pg_policies
   where schemaname = 'public'
     and coalesce(qual, '') || coalesce(with_check, '') ~ '\(\s*select\s+\(\s*select\s+auth\.';
  if v_double > 0 then
    raise exception '% policies com InitPlan duplicado', v_double;
  end if;

  select count(*) into v_total from pg_policies where schemaname = 'public';
  if v_total < 100 then
    raise exception 'contagem de policies caiu para % - abortando', v_total;
  end if;
end
$verif$;