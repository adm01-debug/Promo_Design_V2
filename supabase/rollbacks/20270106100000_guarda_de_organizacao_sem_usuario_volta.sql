-- VOLTA de 20270106100000_guarda_de_organizacao_sem_usuario.sql
--
-- Devolve `public.validate_org_consistency` exatamente ao corpo que esta em
-- producao hoje (conferido em pg_proc.prosrc em 2026-12-31): a exigencia de
-- vinculo volta a ser incondicional, sem a tolerancia a `auth.uid()` nulo.
--
-- Quando usar: se a #480 precisar ser desfeita. Nada mais muda — nao ha dado
-- criado, coluna alterada nem gatilho desligado; o unico efeito da migration e
-- o corpo desta funcao.
--
-- O que NAO volta: nada. A migration nao mexe em `organization_members`, em
-- policies nem em dados.
--
-- Efeito colateral esperado ao desfazer: migration, backfill e `service_role`
-- voltam a ser barrados por este gatilho quando escreverem em `clients` ou
-- `assets` sem usuario logado, e cada backfill precisa desligar o gatilho na
-- mao de novo (`alter table ... disable trigger trg_validate_client_org`).

create or replace function public.validate_org_consistency()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
BEGIN
  IF NEW.organization_id IS NULL THEN
    RAISE EXCEPTION 'organization_id cannot be null';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.organization_members WHERE organization_id = NEW.organization_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'User is not a member of the specified organization';
  END IF;

  RETURN NEW;
END;
$function$;
