-- Fecha o oraculo de existencia das duas RPCs de reprocessamento de fila.
--
-- Defeito: `requeue_os_webhook` e `requeue_integration_event` faziam o lookup do
-- evento ANTES de validar autorizacao. Quem nao e membro da organizacao recebia
-- `ERR_EVENT_NOT_FOUND` para um event_id inexistente e `ERR_NOT_MEMBER` para um
-- event_id existente de outra organizacao, ou seja, dava para descobrir se um
-- evento existe apenas enviando um uuid. As duas funcoes sao SECURITY DEFINER
-- (owner postgres), entao a RLS da fila nao barrava esse lookup.
--
-- Correcao: a autorizacao entra na mesma query do lookup. Sem linha -> o chamador
-- nao tem acesso OU o evento nao existe, e a resposta e a mesma (`ERR_NOT_MEMBER`).
-- Para quem tem acesso, a semantica continua identica: `ERR_ALREADY_DELIVERED`
-- quando o evento ja foi entregue, e o update de reset quando esta pendente/falho.

create or replace function public.requeue_os_webhook(_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_os_id uuid;
  v_status text;
begin
  select q.os_id, q.status
    into v_os_id, v_status
    from public.os_webhook_queue q
    join public.service_orders so on so.id = q.os_id
   where q.event_id = _event_id
     and (
       so.user_id = auth.uid()
       or (
         so.organization_id is not null
         and public.is_member_of(auth.uid(), so.organization_id)
       )
     );

  if not found then
    raise exception 'ERR_NOT_MEMBER';
  end if;

  if v_status = 'delivered' then
    raise exception 'ERR_ALREADY_DELIVERED';
  end if;

  update public.os_webhook_queue
     set status = 'pending',
         attempts = 0,
         next_attempt_at = now(),
         last_error = null
   where event_id = _event_id;

  return jsonb_build_object('ok', true, 'event_id', _event_id, 'status', 'pending');
end;
$$;

create or replace function public.requeue_integration_event(_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_entity text;
  v_entity_id uuid;
  v_status text;
  v_destination text;
begin
  select q.entity, q.entity_id, q.status, q.destination
    into v_entity, v_entity_id, v_status, v_destination
    from public.integration_queue q
   where q.event_id = _event_id
     and (
       (
         q.entity = 'service_order'
         and exists (
           select 1
             from public.service_orders so
            where so.id = q.entity_id
              and (
                so.user_id = auth.uid()
                or (
                  so.organization_id is not null
                  and public.is_member_of(auth.uid(), so.organization_id)
                )
              )
         )
       )
       or (
         q.entity = 'design'
         and exists (
           select 1
             from public.mockup_drafts d
            where d.id = q.entity_id
              and (
                d.user_id = auth.uid()
                or (
                  d.organization_id is not null
                  and public.is_member_of(auth.uid(), d.organization_id)
                )
              )
         )
       )
     );

  if not found then
    raise exception 'ERR_NOT_MEMBER';
  end if;

  if v_status = 'delivered' then
    raise exception 'ERR_ALREADY_DELIVERED';
  end if;

  update public.integration_queue
     set status = 'pending',
         attempts = 0,
         next_attempt_at = now(),
         last_error = null,
         delivered_at = null,
         payload = case
           when v_destination = 'fast_gravacoes'
             and payload ? 'technique'
             then payload || jsonb_build_object(
                    'fg_technique_id',
                    public.integration_fg_technique(payload ->> 'technique')
                  )
           else payload
         end
   where event_id = _event_id;

  return jsonb_build_object(
    'ok', true,
    'event_id', _event_id,
    'status', 'pending',
    'destination', v_destination
  );
end;
$$;

do $verif$
declare
  v_os text;
  v_int text;
begin
  select prosrc into v_os from pg_proc where proname = 'requeue_os_webhook';
  select prosrc into v_int from pg_proc where proname = 'requeue_integration_event';

  if v_os is null or v_int is null then
    raise exception 'requeue: funcao ausente depois do create or replace';
  end if;

  if position('ERR_EVENT_NOT_FOUND' in v_os) > 0
     or position('ERR_EVENT_NOT_FOUND' in v_int) > 0 then
    raise exception 'requeue: o oraculo de existencia continua no corpo';
  end if;

  if position('join public.service_orders' in v_os) = 0
     or position('q.entity = ''service_order''' in v_int) = 0 then
    raise exception 'requeue: autorizacao nao entrou no lookup';
  end if;
end;
$verif$;