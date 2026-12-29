-- =============================================================================
-- E353: a O.S. passa a guardar de qual item do pedido ela é.
--
-- POR QUE: o Champions pede a compra pelo id do item do pedido e o Design só tinha o id da própria O.S.
-- Com chaves diferentes, o Supply não reconhece que é o mesmo item e compra duas vezes. Com o item nas
-- duas pontas, a segunda origem é reconhecida.
--
-- O QUE ENTRA:
--   * `champions_pedido_id` e `champions_item_id` em `service_orders`, os nomes que o Champions já usa.
--     Vêm sempre juntos e só o servidor grava, como as outras chaves do dono (20261230110000);
--   * uma O.S. ativa por item (cap. 03, P21). Cancelada ou arquivada não conta: abre-se outra no lugar;
--   * os dois ids no aviso que sai para os outros sistemas (`integration_os_payload`).
--
-- Efeito em produção: nenhuma O.S. ganha item por aqui. Quem preenche é a abertura automática (E603).
-- O Design segue sem enviar compra ao Supply: isso é a E343.
--
-- Só acrescenta. Pode rodar de novo.
--
-- VOLTA (primeiro a função: o corpo sem os dois ids está em 20261228000000):
--   DROP TRIGGER chave_do_dono_pedido ON public.service_orders;
--   DROP TRIGGER chave_do_dono_item ON public.service_orders;
--   DROP INDEX public.uq_service_orders_item_do_pedido;
--   ALTER TABLE public.service_orders DROP CONSTRAINT service_orders_item_com_pedido_check;
-- As colunas ficam: apagá-las perderia o vínculo já gravado.
-- =============================================================================

ALTER TABLE public.service_orders
  ADD COLUMN IF NOT EXISTS champions_pedido_id uuid,
  ADD COLUMN IF NOT EXISTS champions_item_id   uuid;

COMMENT ON COLUMN public.service_orders.champions_pedido_id IS
  'Chave do dono: id do pedido no Champions. Só o servidor grava.';
COMMENT ON COLUMN public.service_orders.champions_item_id IS
  'Chave do dono: id do item do pedido no Champions. É por ele que o Supply sabe que a compra já foi pedida. Só o servidor grava.';

ALTER TABLE public.service_orders DROP CONSTRAINT IF EXISTS service_orders_item_com_pedido_check;
ALTER TABLE public.service_orders ADD CONSTRAINT service_orders_item_com_pedido_check
  CHECK ((champions_pedido_id IS NULL) = (champions_item_id IS NULL));

CREATE UNIQUE INDEX IF NOT EXISTS uq_service_orders_item_do_pedido
  ON public.service_orders (champions_item_id)
  WHERE champions_item_id IS NOT NULL AND deleted_at IS NULL AND status <> 'cancelada';

CREATE OR REPLACE TRIGGER chave_do_dono_pedido
  BEFORE INSERT OR UPDATE ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION public.chave_do_dono_so_o_servidor('champions_pedido_id');
CREATE OR REPLACE TRIGGER chave_do_dono_item
  BEFORE INSERT OR UPDATE ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION public.chave_do_dono_so_o_servidor('champions_item_id');

CREATE OR REPLACE FUNCTION public.integration_os_payload(_os public.service_orders)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT jsonb_build_object(
    'os_id',               _os.id,
    'os_number',           _os.os_number,
    'status',              _os.status,
    'client_name',         _os.client_name,
    'client_company',      _os.client_company,
    'client_email',        _os.client_email,
    'client_phone',        _os.client_phone,
    'product_name',        _os.product_name,
    'product_sku',         _os.product_sku,
    'product_material',    _os.product_material,
    'technique',           _os.technique,
    'fg_technique_id',     public.integration_fg_technique(_os.technique),
    'quantity',            _os.quantity,
    'delivery_date',       _os.delivery_date,
    'observations',        _os.observations,
    'execucao',            _os.execucao,
    'champions_pedido_id', _os.champions_pedido_id,
    'champions_item_id',   _os.champions_item_id,
    'organization_id',     _os.organization_id,
    'owner_email',         (SELECT u.email FROM auth.users u WHERE u.id = _os.user_id),
    'created_at',          _os.created_at,
    'updated_at',          _os.updated_at
  );
$$;

REVOKE EXECUTE ON FUNCTION public.integration_os_payload(public.service_orders) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.integration_os_payload(public.service_orders) TO service_role;
