-- ============================================================================
-- E644: a decisao do cliente no link de aprovacao passa a valer para o CRM.
--
-- CAUSA
--   `decide_approval` devolvia so `boolean`. Para publicar design.approved /
--   design.rejected no barramento, a edge `mockup-approval` precisaria de uma
--   SEGUNDA leitura do rascunho, em outra transacao: o e-mail do vendedor podia
--   ser lido depois de o dono ter sido trocado, e uma decisao gravada sem essa
--   leitura ficava sem evento para sempre. O CRM (Champions) nunca sabia que o
--   cliente aprovou.
--
-- O QUE MUDA
--   `decide_approval` passa a devolver `table(status, design_id, seller_email,
--   name, product_name, product_sku, thumbnail_url, decided_at, decision_note)`:
--   o estado GRAVADO, na mesma transacao da decisao. Zero linhas continua
--   significando "link ja respondido, expirado ou inexistente" (mesma verdade
--   que o `false` de antes), entao o 409 do cliente nao muda.
--
--   Os tres campos do rascunho saem do snapshot que o cliente viu, para o
--   evento nao depender de o rascunho continuar existindo.
--
-- SEGURANCA
--   Mesma assinatura de entrada, mesmos GRANTs (so service_role). A RPC le
--   auth.users e mockup_drafts por dentro com SECURITY DEFINER — e o mesmo
--   caminho do `integration_design_payload`, que ja entrega owner_email.
--
-- IMPACTO EM PRODUCAO
--   Trocar o tipo de retorno exige recriar a funcao; `drop function` e seguro
--   porque nenhuma view, trigger ou policy a referencia (so a edge function a
--   chama por nome). Idempotente: reaplicar nao muda nada.
-- ============================================================================

drop function if exists public.decide_approval(text, text, text);

create function public.decide_approval(
  _token text,
  _status text,
  _note text default null
) returns table (
  status        text,
  design_id     uuid,
  seller_email  text,
  name          text,
  product_name  text,
  product_sku   text,
  thumbnail_url text,
  decided_at    timestamptz,
  decision_note text
)
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  _affected int;
  _linha    public.approval_tokens;
begin
  if _status not in ('approved','rejected') then
    raise exception 'status invalido: deve ser approved ou rejected';
  end if;

  update public.approval_tokens t
     set status = _status,
         decision_note = coalesce(_note, t.decision_note),
         decided_at = now()
   where t.token = _token
     and t.status = 'pending'
     and t.expires_at > now()
  returning t.* into _linha;
  get diagnostics _affected = row_count;

  if _affected = 0 then
    return;
  end if;

  -- auth.users.email e varchar: sem o cast a funcao devolve 42804 (tipo nao casa
  -- com o `text` prometido). LEFT JOIN porque a decisao ja gravada vale mesmo que
  -- o rascunho tenha sido arquivado: a linha sai com o que houver do rascunho.
  return query
    select t.status,
           t.mockup_id,
           (select u.email::text from auth.users u where u.id = d.user_id),
           d.name,
           d.product_name,
           d.product_sku,
           d.thumbnail_url,
           t.decided_at,
           t.decision_note
      from public.approval_tokens t
      left join public.mockup_drafts d on d.id = t.mockup_id
     where t.id = _linha.id;
end;
$$;

revoke all on function public.decide_approval(text, text, text) from public, anon, authenticated;
grant execute on function public.decide_approval(text, text, text) to service_role;

comment on function public.decide_approval(text, text, text) is
  'Registra a decisao do cliente e devolve o estado gravado (design, vendedor e rascunho) para a publicacao em design.approved/design.rejected (E644). Zero linhas = link ja respondido ou expirado.';