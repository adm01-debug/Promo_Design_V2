-- Quem tirou o que do sistema, e quando.
--
-- A tela chama registrar_saida() antes de baixar, imprimir ou copiar o link; sem registro, nao sai.
-- Quem e quando vem do servidor. O registro fica na trilha (audit_log), com a acao EXPORT.
-- O resumo do cliente junta as OSs dele: so dono e administrador.
--
-- VOLTA:
--   DROP FUNCTION public.registrar_saida(text, uuid, uuid, text);
--   ALTER POLICY "Authenticated can insert audit entries" ON public.audit_log WITH CHECK (((SELECT auth.uid()) = user_id) AND ((organization_id IS NULL) OR public.is_member_of((SELECT auth.uid()), organization_id)));

CREATE OR REPLACE FUNCTION public.registrar_saida(
  _tipo text,
  _organizacao uuid DEFAULT NULL,
  _registro uuid DEFAULT NULL,
  _detalhe text DEFAULT NULL
)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_eu uuid := auth.uid();
  v_org uuid := _organizacao;
  v_tabela text;
BEGIN
  IF v_eu IS NULL THEN
    RAISE EXCEPTION 'Não autenticado' USING ERRCODE = '42501';
  END IF;

  v_tabela := CASE _tipo
    WHEN 'arquivo_original' THEN 'assets'
    WHEN 'link_do_arquivo' THEN 'assets'
    WHEN 'os_pdf' THEN 'service_orders'
    WHEN 'os_impressao' THEN 'service_orders'
    WHEN 'arte_final' THEN 'service_orders'
    WHEN 'manual_da_marca' THEN 'clients'
    WHEN 'resumo_do_cliente' THEN 'clients'
    WHEN 'mockup' THEN 'mockup_drafts'
  END;
  IF v_tabela IS NULL THEN
    RAISE EXCEPTION 'Tipo de saída desconhecido' USING ERRCODE = '22023';
  END IF;

  -- Com registro, a organizacao e a dele; a que veio da tela nao conta.
  IF _registro IS NOT NULL THEN
    EXECUTE format('SELECT organization_id FROM public.%I WHERE id = $1', v_tabela)
      INTO v_org USING _registro;
  ELSIF v_tabela IN ('assets', 'clients') THEN
    v_org := NULL;
  END IF;

  IF v_org IS NULL OR NOT public.is_member_of(v_eu, v_org) THEN
    RAISE EXCEPTION 'Registro não encontrado' USING ERRCODE = '42501';
  END IF;
  IF _tipo = 'resumo_do_cliente' AND NOT public.has_any_role(
    v_eu, v_org, ARRAY['owner'::public.app_role, 'admin'::public.app_role]
  ) THEN
    RAISE EXCEPTION 'Só dono ou administrador' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.audit_log (organization_id, user_id, table_name, record_id, action, new_values)
  VALUES (
    v_org, v_eu, v_tabela, _registro, 'EXPORT',
    jsonb_build_object('tipo', _tipo, 'detalhe', left(_detalhe, 200))
  );
END;
$function$;

COMMENT ON FUNCTION public.registrar_saida(text, uuid, uuid, text) IS
  'Registra na trilha quem baixou, imprimiu ou copiou o link de que. Chamada pela tela antes da saida.';
REVOKE ALL ON FUNCTION public.registrar_saida(text, uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_saida(text, uuid, uuid, text) TO authenticated;

-- A tela grava telemetria direto na trilha; registro de saida, so pela funcao.
ALTER POLICY "Authenticated can insert audit entries" ON public.audit_log
  WITH CHECK (
    ((SELECT auth.uid()) = user_id)
    AND action <> 'EXPORT'
    AND ((organization_id IS NULL) OR public.is_member_of((SELECT auth.uid()), organization_id))
  );
