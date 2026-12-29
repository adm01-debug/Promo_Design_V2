-- E039: nascem as colunas da chave do dono, vazias.
--
-- A 20261230100000 declarou as tabelas e a rotina `chaves_mestras_aplicar()`, mas nada a chamou.
-- Aqui ela roda e cria, com indice e comentario:
--   clients.cnpj, service_orders.cnpj, client_contacts.singu_contato_id, catalog_products.gifts_produto_id
-- Preencher e outra etapa, com o Singu e o Gifts.
--
-- Coluna nova herda a permissao da tabela: quem edita a linha passaria a gravar a chave. O gatilho
-- abaixo deixa so o servidor gravar. A leitura segue a regra que a linha ja tem.
--
-- VOLTA (as colunas so podem sair enquanto estiverem vazias):
--   DROP FUNCTION public.chave_do_dono_so_o_servidor() CASCADE;  -- leva os quatro gatilhos
--   ALTER TABLE public.clients DROP COLUMN cnpj;
--   ALTER TABLE public.service_orders DROP COLUMN cnpj;
--   ALTER TABLE public.client_contacts DROP COLUMN singu_contato_id;
--   ALTER TABLE public.catalog_products DROP COLUMN gifts_produto_id;

CREATE OR REPLACE FUNCTION public.chave_do_dono_so_o_servidor()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  coluna constant text := TG_ARGV[0];
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;
  IF (TG_OP = 'INSERT' AND (to_jsonb(NEW) ->> coluna) IS NOT NULL)
     OR (TG_OP = 'UPDATE' AND (to_jsonb(NEW) -> coluna) IS DISTINCT FROM (to_jsonb(OLD) -> coluna))
  THEN
    RAISE EXCEPTION 'A chave do cadastro mestre so e gravada pelo servidor'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.chave_do_dono_so_o_servidor() IS
  'E039: a coluna da chave do dono (argumento do gatilho) so muda pelo servidor.';

REVOKE ALL ON FUNCTION public.chave_do_dono_so_o_servidor() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  faltam text;
BEGIN
  PERFORM public.chaves_mestras_aplicar();

  -- A rotina pula tabela que nao existe; aqui isso e erro, e nada fica pela metade.
  SELECT string_agg(a.tabela || '.' || r.coluna, ', ') INTO faltam
    FROM public.chave_mestra_alvo a
    JOIN public.chave_mestra_registro r ON r.entidade = a.entidade
   WHERE NOT EXISTS (
     SELECT 1 FROM pg_catalog.pg_attribute
      WHERE attrelid = to_regclass(a.tabela) AND attname = r.coluna AND NOT attisdropped
   );
  IF faltam IS NOT NULL THEN
    RAISE EXCEPTION 'E039: nao nasceram %', faltam;
  END IF;
END;
$$;

CREATE OR REPLACE TRIGGER chave_do_dono_so_o_servidor
  BEFORE INSERT OR UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.chave_do_dono_so_o_servidor('cnpj');

CREATE OR REPLACE TRIGGER chave_do_dono_so_o_servidor
  BEFORE INSERT OR UPDATE ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION public.chave_do_dono_so_o_servidor('cnpj');

CREATE OR REPLACE TRIGGER chave_do_dono_so_o_servidor
  BEFORE INSERT OR UPDATE ON public.client_contacts
  FOR EACH ROW EXECUTE FUNCTION public.chave_do_dono_so_o_servidor('singu_contato_id');

CREATE OR REPLACE TRIGGER chave_do_dono_so_o_servidor
  BEFORE INSERT OR UPDATE ON public.catalog_products
  FOR EACH ROW EXECUTE FUNCTION public.chave_do_dono_so_o_servidor('gifts_produto_id');
