-- execucao da OS: onde a peca e gravada.
--
-- "interna" = gravada no Fast Gravacoes (producao propria);
-- "externa" = fabricada por fornecedor ou gravada por gravadora de terceiro,
--             compra liberada pelo Promo Supply.
--
-- Pedido do coordenador (mural 2026-12-27 15:11): o Design e o dono do dado e
-- precisa envia-lo no aviso `os.closed` -> `receive-os-sync`. O Supply e o
-- Fast leem o campo nas regras R-17/R-18 (`promo_tarefas_regras_semente.sql`)
-- e o schema do evento `os.fechada@1` ja declara o enum
-- ("interna"|"externa", ausente em produtor anterior a 0.23.0) — por isso o
-- default e NULL e nao 'interna': OS antiga nao afirmou nada.
--
-- Sem default preenchido: OS sem informacao continua casando em R-17 e R-18
-- (`execucao vazio`), como antes da coluna existir.
ALTER TABLE public.service_orders
  ADD COLUMN IF NOT EXISTS execucao TEXT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'service_orders_execucao_check'
      AND conrelid = 'public.service_orders'::regclass
  ) THEN
    ALTER TABLE public.service_orders
      ADD CONSTRAINT service_orders_execucao_check
      CHECK (execucao IS NULL OR execucao IN ('interna', 'externa'));
  END IF;
END
$$;

COMMENT ON COLUMN public.service_orders.execucao IS
  'interna = gravada no Fast; externa = fabricado/gravadora de terceiro (compra pelo Supply). NULL = nao informado.';

-- Snapshot enviado ao Fast e ao Supply passa a carregar o campo.
CREATE OR REPLACE FUNCTION public.integration_os_payload(_os public.service_orders)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT jsonb_build_object(
    'os_id',             _os.id,
    'os_number',         _os.os_number,
    'status',            _os.status,
    'client_name',       _os.client_name,
    'client_company',    _os.client_company,
    'client_email',      _os.client_email,
    'client_phone',      _os.client_phone,
    'product_name',      _os.product_name,
    'product_sku',       _os.product_sku,
    'product_material',  _os.product_material,
    'technique',         _os.technique,
    'fg_technique_id',   public.integration_fg_technique(_os.technique),
    'quantity',          _os.quantity,
    'delivery_date',     _os.delivery_date,
    'observations',      _os.observations,
    'execucao',          _os.execucao,
    'organization_id',   _os.organization_id,
    'owner_email',       (SELECT u.email FROM auth.users u WHERE u.id = _os.user_id),
    'created_at',        _os.created_at,
    'updated_at',        _os.updated_at
  );
$$;

REVOKE EXECUTE ON FUNCTION public.integration_os_payload(public.service_orders)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.integration_os_payload(public.service_orders)
  TO service_role;
