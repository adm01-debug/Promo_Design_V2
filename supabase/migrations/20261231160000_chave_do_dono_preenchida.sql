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
--     documento tem 14 posicoes alfanumericas e digito verificador certo,
--     depois de tirar a mascara.
--     A letra faz parte da chave (IN RFB 2.229/2024): nada de so-digitos.
--   * NAO preenche CPF (11 posicoes), documento invalido nem CNPJ com digito
--     verificador errado: essa linha fica em `vw_chaves_sem_dono` para o dono
--     cadastrar a empresa no Singu. Os 8 clientes de producao em 2026-12-29 tem
--     o digito errado (cadastro de demonstracao), entao hoje nada e preenchido.
--   * `catalog_products` fica de fora de proposito: o produto e do Gifts e o id
--     tem de vir de la, nunca inventado aqui.
--
-- Nao apaga nada. Pode rodar de novo: so olha quem esta sem `cnpj`.
--
-- VOLTA (so desfaz o que veio de `document`):
--   update public.clients set cnpj = null
--    where cnpj = upper(regexp_replace(document, '[^0-9A-Za-z]', '', 'g'));
-- =============================================================================

with candidato as (
  select id, upper(regexp_replace(document, '[^0-9A-Za-z]', '', 'g')) as chave
    from public.clients
   where cnpj is null
), conferido as (
  -- Digito verificador (IN RFB 2.229/2024): cada posicao vale o codigo ASCII menos 48,
  -- com pesos de 2 a 9 da direita para a esquerda, modulo 11.
  select c.id, c.chave
    from candidato c
   where c.chave ~ '^[0-9A-Z]{12}[0-9]{2}$'
     and c.chave !~ '^(.)\1{13}$'
     and right(c.chave, 2) = (
       select string_agg(case when d.soma % 11 < 2 then 0 else 11 - d.soma % 11 end::text, '' order by d.n)
         from (
           select n, sum((ascii(substr(c.chave, i, 1)) - 48) * (2 + (n - i) % 8)) as soma
             from generate_series(12, 13) n, generate_series(1, n) i
            group by n
         ) d
     )
)
update public.clients c
   set cnpj = f.chave
  from conferido f
 where f.id = c.id;

comment on column public.clients.cnpj is
  'E039: chave do dono (cliente). CNPJ alfanumerico de 14 posicoes, sem mascara; preenchido de `document` pela 20261231160000. Letra faz parte da chave.';
