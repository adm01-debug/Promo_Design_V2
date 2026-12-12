-- Motivo: tres policies de UPDATE em public tinham USING mas nenhum WITH CHECK
-- explicito. O Postgres hoje reaproveita USING como check da linha nova, entao o
-- resultado e seguro, mas o dia em que alguem reescrever o USING o check muda junto
-- sem aviso. Declarar o WITH CHECK deixa a regra explicita e independente.
--
-- Todas as tres expressoes sao copias byte a byte do USING vigente em producao
-- (medido em 12/12). Nenhuma condicao foi afrouxada nem endurecida.
--
-- O lint do Supabase NAO sinaliza estas tres: o linter procura USING (true) e
-- policies sobrepostas. Elas aparecem na varredura do §5 do relatorio de auditoria
-- (docs/audit/BACKEND_AUDIT_REPORT.md), que lista o que pode virar incidente se
-- alguem reescrever o USING sem perceber que ele tambem e o WITH CHECK.

drop policy if exists "Editors update character profiles" on public.character_profiles;
create policy "Editors update character profiles"
  on public.character_profiles
  for update
  to authenticated
  using (
    public.is_member_of((select auth.uid()), organization_id)
    and public.has_any_role(
      (select auth.uid()),
      organization_id,
      array['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]
    )
  )
  with check (
    public.is_member_of((select auth.uid()), organization_id)
    and public.has_any_role(
      (select auth.uid()),
      organization_id,
      array['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]
    )
  );

drop policy if exists "Editors update collections" on public.dam_collections;
create policy "Editors update collections"
  on public.dam_collections
  for update
  to authenticated
  using (
    public.is_member_of((select auth.uid()), organization_id)
    and public.has_any_role(
      (select auth.uid()),
      organization_id,
      array['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]
    )
  )
  with check (
    public.is_member_of((select auth.uid()), organization_id)
    and public.has_any_role(
      (select auth.uid()),
      organization_id,
      array['owner'::public.app_role, 'admin'::public.app_role, 'designer'::public.app_role]
    )
  );

drop policy if exists "Users update own saved searches" on public.dam_saved_searches;
create policy "Users update own saved searches"
  on public.dam_saved_searches
  for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and public.is_member_of((select auth.uid()), organization_id)
  )
  with check (
    (select auth.uid()) = user_id
    and public.is_member_of((select auth.uid()), organization_id)
  );

do $verif$
declare
  v_falta text;
begin
  select string_agg(p.tablename || '.' || p.policyname, ', ' order by p.tablename)
    into v_falta
    from pg_policies p
   where p.schemaname = 'public'
     and p.cmd = 'UPDATE'
     and p.with_check is null
     and (p.roles::text like '%authenticated%' or p.roles::text like '%public%' or p.roles::text like '%anon%');

  if coalesce(v_falta, '') <> '' then
    raise exception 'policies de UPDATE sem WITH CHECK explicito: %', v_falta;
  end if;
end;
$verif$;
