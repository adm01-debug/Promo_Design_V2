-- Volta da 20270110100000_decisao_do_cliente_vai_ao_crm.sql (E644).
--
-- Desfaz SO o que esta migration fez: devolve `public.decide_approval(text,
-- text, text)` a assinatura e ao corpo anteriores (20261121110000), com o
-- retorno `boolean` e os mesmos GRANTs (so service_role).
--
-- Nada e apagado: as linhas de `approval_tokens` gravadas pela versao nova
-- continuam validas (a decisao ja registrada nao muda). A edge
-- `mockup-approval` precisa voltar junto para o formato booleano, senao le
-- uma tabela onde esperava um booleano; o arquivo de rollback so cobre o banco.
begin;

drop function if exists public.decide_approval(text, text, text);

CREATE OR REPLACE FUNCTION public.decide_approval(
  _token text,
  _status text,
  _note text DEFAULT NULL
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  _affected int;
BEGIN
  IF _status NOT IN ('approved','rejected') THEN
    RAISE EXCEPTION 'status invalido: deve ser approved ou rejected';
  END IF;

  UPDATE public.approval_tokens t
     SET status = _status,
         decision_note = COALESCE(_note, t.decision_note),
         decided_at = now()
   WHERE t.token = _token
     AND t.status = 'pending'
     AND t.expires_at > now();
  GET DIAGNOSTICS _affected = ROW_COUNT;

  RETURN _affected = 1;
END;
$$;


REVOKE ALL ON FUNCTION public.decide_approval(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT ALL ON FUNCTION public.decide_approval(text, text, text) TO service_role;

comment on function public.decide_approval(text, text, text) is null;

commit;
