-- =============================================================================
-- E039: preenche a chave do dono que já esta escrita no cadastro.
--
-- POR QUE: a migration 20261230100000 criou as colunas da chave do dono
-- (`cnpj` em clients, `singu_contato_id`, `gifts_produto_id`, `singu_empresa_id`
-- em service_orders) e nada as preencheu. Medido em producao:
--   clients: 8 de 8 com `document` no formato CNPJ, 0 com `cnpj`;
--   catalog_products: 36 linhas, 0 com `gifts_produto_id`.
-- Sem preencher, `design_os_fechada_dados` publica evento sem o vinculo entre
-- sistemas e o substituto do Bitrix segue oco (PND / _master.md E039).
--
-- O QUE ENTRA:
--   * `cnpj` de `clients` copiado de `document` quando, e so quando, o
--     documento tem 14 posicoes alfanumericas depois de tirar a mascara.
--     A letra faz parte da chave (IN RFB 2.229/2024): nada de so-digitos.
--   * NAO preenche CPF (11 posicoes) nem documento invalido: essa linha fica
--     em `vw_chaves_sem_dono` para o dono cadastrar a empresa no Singu.
--   * `catalog_products` fica de fora de proposito: o produto e do Gifts e o id
--     tem de vir de la, nunca inventado aqui.
--
-- Nao apaga nada. Idempotente: as duas guardas (`cnpj is null` e
-- `cnpj is distinct from`) fazem a segunda execucao nao encontrar linha.
--
-- GATILHO DESLIGADO SO NESTA TRANSACAO: `trg_validate_client_org`
-- (20260513184438) exige que `auth.uid()` seja membro da organizacao do registro,
-- e numa migration nao ha usuario logado - o deploy de 2026-12-29 morreu tres
-- vezes com `User is not a member of the specified organization` (SQLSTATE P0001)
-- por causa disso. O proprio repo ja resolve assim: `scripts/seed-database.mjs`
-- e `scripts/sql/seed-database.sql` desligam e religam este mesmo gatilho para
-- escrever sem usuario. `ENABLE` e transacional no Postgres, entao a guarda volta
-- ligada no mesmo commit - nao fica desligada nem por um instante depois dele.
-- A guarda em si NAO muda: requisicao de usuario continua exatamente como era.
-- Desligar gatilho exige ser dono da tabela (no Supabase, `postgres`; e quem
-- aplica a migration); se nao for, o ALTER falha e a migration inteira desfaz.
--
-- VOLTA:
--   update public.clients c
--      set cnpj = null
--    where exists (
--      select 1 from public.clients o
--       where o.cnpj = c.cnpj and o.cnpj is not null
--         and o.updated_at < c.updated_at
--    );
--   -- na pratica: `update public.clients set cnpj = null
--   --            where created_at < '<data desta migration>';`
-- =============================================================================

-- `ENABLE TRIGGER` e transacional: se o UPDATE falhar, o DESLIGA tambem desfaz.
alter table public.clients disable trigger trg_validate_client_org;

update public.clients c
   set cnpj = upper(regexp_replace(c.document, '[^0-9A-Za-z]', '', 'g'))
 where c.cnpj is null
   and c.document is not null
   and length(regexp_replace(upper(c.document), '[^0-9A-Z]', '', 'g')) = 14
   and c.cnpj is distinct from upper(regexp_replace(c.document, '[^0-9A-Za-z]', '', 'g'));

alter table public.clients enable trigger trg_validate_client_org;

comment on column public.clients.cnpj is
  'E039: chave do dono (cliente). CNPJ alfanumerico de 14 posicoes, sem mascara; preenchido de `document` pela 20261231180000. Letra faz parte da chave.';
