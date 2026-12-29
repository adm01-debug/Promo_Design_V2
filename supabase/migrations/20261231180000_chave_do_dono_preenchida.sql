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

update public.clients c
   set cnpj = upper(regexp_replace(c.document, '[^0-9A-Za-z]', '', 'g'))
 where c.cnpj is null
   and c.document is not null
   and length(regexp_replace(upper(c.document), '[^0-9A-Z]', '', 'g')) = 14
   and c.cnpj is distinct from upper(regexp_replace(c.document, '[^0-9A-Za-z]', '', 'g'));

comment on column public.clients.cnpj is
  'E039: chave do dono (cliente). CNPJ alfanumerico de 14 posicoes, sem mascara; preenchido de `document` pela 20261231180000. Letra faz parte da chave.';
