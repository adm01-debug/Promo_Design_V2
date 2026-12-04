-- enterprise-audit-report §1 / auditoria de implementacao 3.4:
-- "All changes tracked in audit_log". Ate aqui so 8 tabelas tinham trigger de
-- auditoria. Este migration cobre as tabelas de conteudo que o cliente cria,
-- edita e apaga e que ainda nao tinham registro:
--
--   mockup_drafts, magic_up_jobs, magic_up_styles, magicup_history,
--   videos, dam_collections, client_contacts, product_categories
--
-- Ficam de fora, deliberadamente:
--   approval_tokens / brand_share_tokens — tokens de acesso; persistir o valor
--     em audit_log criaria uma copia permanente de um segredo.
--   dam_collection_assets — tabela de juncao; o volume de linhas por operacao
--     nao compensa (a colecao em si ja e auditada).
--
-- record_audit_event() ja trata INSERT/UPDATE/DELETE, preenche changed_fields
-- em UPDATE e resolve organization_id quando a coluna existe.

DO $$
DECLARE
  v_tbl text;
  v_tables text[] := ARRAY[
    'mockup_drafts',
    'magic_up_jobs',
    'magic_up_styles',
    'magicup_history',
    'videos',
    'dam_collections',
    'client_contacts',
    'product_categories'
  ];
  v_trigger text;
BEGIN
  FOREACH v_tbl IN ARRAY v_tables LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = v_tbl AND c.relkind = 'r'
    ) THEN
      RAISE NOTICE 'tabela %.% inexistente — trigger de auditoria ignorado', 'public', v_tbl;
      CONTINUE;
    END IF;

    v_trigger := 'trg_audit_' || v_tbl;

    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger t
      JOIN pg_class c ON c.oid = t.tgrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = v_tbl AND t.tgname = v_trigger
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION public.record_audit_event()',
        v_trigger, v_tbl
      );
    END IF;
  END LOOP;
END $$;