-- Convite da organizacao: vale para a pessoa convidada, uma vez, dentro do prazo.
--
--   1. A trilha guarda quem, quando e o que mudou, sem codigo de acesso, em qualquer tabela.
--   2. Aceitar compara o e-mail do convite com o e-mail confirmado da conta. Quem ja e membro
--      continua com o papel que tem: papel se muda na tela de membros.
--   3. Criar convite segue a mesma regra de incluir membro: so dono convida dono, e o convite
--      sai em nome de quem o criou.
--
-- VOLTA: recriar record_audit_event (20261212130000) e accept_organization_invite pela versao
-- anterior do historico, e:
--   ALTER POLICY "Org admins can create invites" ON public.organization_invites WITH CHECK (public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role]));

-- 1. Trilha ------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_audit_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_old JSONB;
  v_new JSONB;
  v_org_id UUID;
  v_record_id UUID;
  v_changed_fields JSONB;
  v_src JSONB;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_old := to_jsonb(OLD);
    v_src := v_old;
  ELSIF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);
    v_src := v_new;
  ELSE
    v_new := to_jsonb(NEW);
    v_src := v_new;
  END IF;

  v_record_id := (v_src->>'id')::UUID;

  IF v_src ? 'organization_id' AND (v_src->>'organization_id') IS NOT NULL THEN
    v_org_id := (v_src->>'organization_id')::UUID;
  END IF;

  -- GUARD: segredo de acesso nunca entra na trilha de auditoria, seja qual for a tabela.
  v_old := v_old - 'token';
  v_new := v_new - 'token';

  IF TG_OP = 'UPDATE' THEN
    SELECT COALESCE(jsonb_object_agg(key, value), '{}'::jsonb)
      INTO v_changed_fields
      FROM jsonb_each(v_new)
     WHERE v_new -> key IS DISTINCT FROM v_old -> key;
  END IF;

  INSERT INTO public.audit_log (
    organization_id, user_id, table_name, record_id, action,
    old_values, new_values, changed_fields
  ) VALUES (
    v_org_id, auth.uid(), TG_TABLE_NAME, v_record_id, TG_OP,
    v_old, v_new, v_changed_fields
  );

  RETURN COALESCE(NEW, OLD);
END;
$function$;

-- O que ja foi gravado: sai so o codigo, a linha da trilha fica.
UPDATE public.audit_log
   SET old_values = old_values - 'token',
       new_values = new_values - 'token',
       changed_fields = changed_fields - 'token'
 WHERE old_values ? 'token' OR new_values ? 'token' OR changed_fields ? 'token';

-- 2. Aceitar -----------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.accept_organization_invite(_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_invite RECORD;
  v_user_id UUID := auth.uid();
  v_email TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;

  -- O e-mail vem da conta, e so conta o confirmado.
  SELECT lower(u.email) INTO v_email
  FROM auth.users u
  WHERE u.id = v_user_id AND u.email_confirmed_at IS NOT NULL;

  -- FOR UPDATE: dois cliques ao mesmo tempo usam o convite uma vez so.
  SELECT * INTO v_invite
  FROM public.organization_invites
  WHERE token = _token
    AND lower(email) = v_email
    AND accepted_at IS NULL
    AND expires_at > now()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Convite inválido ou expirado';
  END IF;

  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (v_invite.organization_id, v_user_id, v_invite.role)
  ON CONFLICT (organization_id, user_id) DO NOTHING;

  UPDATE public.organization_invites
  SET accepted_at = now()
  WHERE id = v_invite.id;

  RETURN jsonb_build_object(
    'ok', true,
    'organization_id', v_invite.organization_id
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.accept_organization_invite(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_organization_invite(uuid) TO authenticated, service_role;

-- 3. Convidar ----------------------------------------------------------------------------------
ALTER POLICY "Org admins can create invites" ON public.organization_invites
  WITH CHECK (
    invited_by = (SELECT auth.uid())
    AND public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner'::public.app_role, 'admin'::public.app_role])
    AND (
      role <> 'owner'::public.app_role
      OR public.has_any_role((SELECT auth.uid()), organization_id, ARRAY['owner'::public.app_role])
    )
  );
