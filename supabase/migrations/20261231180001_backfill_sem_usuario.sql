-- O backfill da chave do dono (20261231180000) nao consegue rodar: o gatilho
-- `trg_validate_client_org` (20260513184438) exige que `auth.uid()` seja membro
-- da organizacao DO REGISTRO em toda escrita em `clients`. Sem usuario logado
-- (migration, job, service_role) `auth.uid()` e nulo, o EXISTS nunca casa e a
-- escrita morre com `User is not a member of the specified organization`
-- (SQLSTATE P0001). O deploy de 2026-12-29 16:24 e o de 16:48 falharam ai:
--   ERROR: User is not a member of the specified organization (SQLSTATE P0001)
--
-- A protecao existe para impedir que um usuario logado grave fora da propria
-- organizacao. Sem usuario logado nao ha "propria organizacao" a violar: o caminho
-- legitimo e o servidor (service_role, migration, backfill). A regra continua
-- valendo inteira para requisicao de usuario - o teste e so "ha usuario?".
--
-- `validate_org_consistency` e o unico gatilho de `clients` e de `assets`
-- (trg_validate_client_org, trg_validate_asset_org); nao existe outra guarda
-- equivalente no banco.
--
-- VOLTA: recriar a funcao pela 20260513184451_b4d3964b (search_path = public) -
-- basta remover o IF de `auth.uid() is not null` e deixar o bloco do EXISTS.

create or replace function public.validate_org_consistency()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
begin
  if new.organization_id is null then
    raise exception 'organization_id cannot be null';
  end if;

  -- Sem usuario logado (migration, backfill, service_role) nao ha organizacao a
  -- proteger; com usuario, a exigencia de vinculo continua identica.
  if auth.uid() is not null and not exists (
    select 1
      from public.organization_members
     where organization_id = new.organization_id
       and user_id = auth.uid()
  ) then
    raise exception 'User is not a member of the specified organization';
  end if;

  return new;
end;
$function$;

revoke execute on function public.validate_org_consistency() from public, anon;
grant execute on function public.validate_org_consistency() to authenticated, service_role;

-- ORDEM: o `supabase db push` aplica em ordem de nome de arquivo. Esta migration
-- PRECISA vir antes de 20261231180000_chave_do_dono_preenchida.sql, senao o
-- backfill roda com a guarda antiga e o deploy falha de novo (foi o que
-- aconteceu em 2026-12-29 16:48, quando as duas estavam invertidas).
