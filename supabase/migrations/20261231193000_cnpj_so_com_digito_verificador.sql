-- =============================================================================
-- E039: só vira chave do dono o CNPJ com dígito verificador certo.
--
-- POR QUE: a 20261231180000 copiou `document` -> `cnpj` conferindo apenas o
-- tamanho (14 posições). Os 8 clientes de produção são cadastro de demonstração
-- e têm dígito errado: o backfill gravou chave de dono falsa, que se propagaria
-- para o Champions e o Supply como identificador de empresa inexistente.
-- Medido em produção depois do deploy de 2026-12-29:
--   8 de 8 `clients.cnpj` preenchidos, 0 de 8 com dígito verificador válido;
--   esperado x gravado: 12345678000195 x 12345678000190, e assim nos oito.
--
-- O QUE ENTRA:
--   1. desfaz o que veio de `document` e está com dígito errado;
--   2. o preenchimento passa a exigir dígito verificador (IN RFB 2.229/2024):
--      cada posição vale o código ASCII menos 48, pesos de 2 a 9 da direita
--      para a esquerda, módulo 11. A letra faz parte da chave.
--   3. desliga `trg_validate_client_org` só nesta transação, como a
--      20261231180000: não há usuário logado numa migration.
--
-- Não apaga cliente, não arquiva, não toca em `document`. Quem tem CNPJ errado
-- fica sem chave e aparece em `vw_chaves_sem_dono` até cadastrar a empresa no
-- Singu. Pode rodar de novo.
--
-- VOLTA: o estado anterior é o da própria 20261231180000 (chave de 14 posições
-- sem conferir dígito). Para desfazer esta migration sem voltar aquela:
--   update public.clients set cnpj = null
--    where cnpj = upper(regexp_replace(document, '[^0-9A-Za-z]', '', 'g'));
-- As chaves válidas continuam: apagá-las perderia vínculo legítimo.
-- =============================================================================

alter table public.clients disable trigger trg_validate_client_org;

-- 1. sai a chave falsa: só quando ela saiu de `document` (nunca sobrescreve
--    chave cadastrada à mão).
update public.clients
   set cnpj = null
 where cnpj is not null
   and cnpj = upper(regexp_replace(coalesce(document, ''), '[^0-9A-Za-z]', '', 'g'));

-- 2. entra a chave conferida.
-- Dígito verificador (IN RFB 2.229/2024) calculado posição a posição: cada
-- caractere vale o código ASCII menos 48, com pesos de 2 a 9 da direita para a
-- esquerda, módulo 11. `p_tamanho` 12 confere o 1º dígito, 13 confere o 2º.
create or replace function pg_temp.cnpj_digitos(p_chave text)
returns text language sql immutable as $$
  select string_agg(
           case when x.soma % 11 < 2 then 0 else 11 - x.soma % 11 end::text, ''
           order by d.n)
    from generate_series(12, 13) as d(n),
         lateral (
           select sum((ascii(substr(p_chave, i, 1)) - 48) * (2 + (d.n - i) % 8)) as soma
             from generate_series(1, d.n) as i
         ) as x
$$;

with candidato as (
  select id, upper(regexp_replace(document, '[^0-9A-Za-z]', '', 'g')) as chave
    from public.clients
   where cnpj is null
), conferido as (
  select id, chave
    from candidato
   where chave ~ '^[0-9A-Z]{12}[0-9]{2}$'
     and chave !~ '^(.)\1{13}$'
     and right(chave, 2) = pg_temp.cnpj_digitos(chave)
)
update public.clients c
   set cnpj = f.chave
  from conferido f
 where f.id = c.id;

alter table public.clients enable trigger trg_validate_client_org;

comment on column public.clients.cnpj is
  'E039: chave do dono (cliente). CNPJ alfanumerico de 14 posicoes, sem mascara, com digito verificador conferido (IN RFB 2.229/2024); preenchido de `document` pela 20261231193000. Letra faz parte da chave.';
