-- =============================================================================
-- Resgate da PR #451 (fechada sem merge em 2026-12-30): a guarda de organizacao
-- passa a tolerar contexto sem usuario.
--
-- POR QUE: `validate_org_consistency` exige que `auth.uid()` seja membro da
-- organizacao do registro. Em migration, backfill e `service_role` nao existe
-- usuario logado — `auth.uid()` e NULL — e a guarda reprova qualquer escrita,
-- inclusive a do proprio deploy. Foi o que a #450/#451 tentaram consertar
-- desligando o gatilho na mao (`disable trigger trg_validate_client_org`) em
-- cada migration de backfill, e o que a #453/#454 tiveram de repetir.
--
-- Medido em producao em 2026-12-30: `pg_proc.prosrc` de
-- `validate_org_consistency` ainda diz
--   IF NOT EXISTS (... user_id = auth.uid()) THEN RAISE ...
-- sem nenhuma tolerancia a NULL. Ou seja, o ganho da #451 nunca chegou.
--
-- O QUE ENTRA: a exigencia passa a valer so quando ha usuario logado. Para
-- usuario, a regra e identica: continua barrando escrita em organizacao alheia.
-- Sem usuario nao ha organizacao a proteger — quem chega ali e o proprio deploy
-- ou o `service_role`, que ja tem bypass de RLS.
--
-- Nao apaga dado, nao desliga gatilho nenhum, nao afrouxa a guarda para quem
-- esta logado. Pode rodar de novo (`create or replace`).
--
-- VOLTA: o estado anterior e o corpo da 20261204140000 (com a exigencia
-- incondicional); nao ha rollback automatico porque o unico efeito e permitir
-- escrita onde nao ha usuario, que e justamente o que se quer.
-- =============================================================================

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

comment on function public.validate_org_consistency() is
  'Guarda de organizacao: exige organization_id e, quando ha usuario logado (auth.uid() nao nulo), exige vinculo em organization_members. Contexto sem usuario (migration, backfill, service_role) passa. Resgate da PR #451 pela 20270106100000.';
