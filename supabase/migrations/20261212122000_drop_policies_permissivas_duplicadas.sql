-- Duas policies permissivas estao duplicadas: mesmo comando, mesma expressao,
-- e a sobrevivente vale para um conjunto de roles que inclui o da removida
-- (`public` alcanca `authenticated`). Como policies permissivas sao somadas com
-- OR, remover a duplicata nao muda o que qualquer usuario enxerga - medido
-- comparando o OR efetivo por (tabela, comando, role) antes e depois.
--
-- Reduz o advisor multiple_permissive_policies e o numero de expressoes
-- avaliadas por linha nas consultas a essas duas tabelas.
drop policy if exists "Owners and admins can delete clients" on public.clients;
drop policy if exists "Users can delete own magicup history" on public.magicup_history;

do $verif$
declare
  v_n int;
begin
  select count(*) into v_n
    from pg_policies
   where schemaname = 'public' and permissive = 'PERMISSIVE'
     and tablename = 'clients' and cmd in ('DELETE', 'ALL')
     and 'public' = any(roles);
  if v_n = 0 then
    raise exception 'clients perdeu a policy de delete';
  end if;

  select count(*) into v_n
    from pg_policies
   where schemaname = 'public' and permissive = 'PERMISSIVE'
     and tablename = 'magicup_history' and cmd in ('DELETE', 'ALL')
     and 'public' = any(roles);
  if v_n = 0 then
    raise exception 'magicup_history perdeu a policy de delete';
  end if;
end
$verif$;