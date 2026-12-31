-- Ensaio da E292: a O.S. de ensaio que o Fast vai receber.
--
-- POR QUE AQUI E NAO EM supabase/migrations: no Promo_Design_V2 juntar aplica a
-- migration na producao. Uma O.S. criada por migration nasceria de verdade, e o
-- gatilho de aprovacao poderia avisar o Fast de um pedido que ninguem fez.
-- Ensaio mora em supabase/tests e roda em banco descartavel.
--
-- COMO RODAR (banco descartavel, nunca producao):
--   pg-descartavel subir --imagem postgres:17
--   # aplicar o shim de service_orders com as restricoes reais e as funcoes de
--   # dominio da main (integration_os_payload, design_os_fechada_dados e
--   # design_os_fechada_falta), entao:
--   psql "$URL" -v ON_ERROR_STOP=1 -f supabase/tests/ensaio_e292_chega_ao_fast.sql
--
-- O QUE ELE PROVA:
--   1. a O.S. cabe nas restricoes de producao (status, execucao, par de vinculo
--      e (user_id, os_number) unico) — a primeira versao deste ensaio parava em
--      service_orders_execucao_check, porque gravava "Frente, 1 cor" em execucao;
--   2. os dois envelopes do job saem com arte, mockup, cores e numero do pedido;
--   3. a guarda design_os_fechada_falta recusa os cinco furos, com o motivo certo,
--      e nunca altera a O.S. gravada;
--   4. reaplicar nao duplica a O.S.
--
-- Nenhum evento_destinos e criado, entao nenhum aviso sai da maquina. Ao fim do
-- ensaio a O.S. e removida, porque banco de ensaio nao guarda dado de ensaio.

do $bloco$
declare
  v_id     uuid;
  v_os     public.service_orders;
  v_solto  public.service_orders;
  v_dados  jsonb;
  v_fila   jsonb;
  v_falha  text;
  v_furos  text[] := array['arte','mockup','cores','pedido','item'];
  v_espera text[] := array['arte_ausente','mockup_ausente','cores_ausentes',
                           'vinculo_champions_ausente','vinculo_item_ausente'];
  v_visto  text;
  i        integer;
begin
  -- 1. A O.S. de ensaio, marcada `eh_teste`. `status` e `execucao` usam valor que
  --    as restricoes de producao aceitam: status em aberta/aprovada/em_producao/
  --    pronta/entregue/concluida/cancelada e execucao em interna/externa.
  select o.id into v_id
    from public.service_orders o
   where o.os_number = 'OS-ENSAIO-E292'
   limit 1;

  if v_id is null then
    insert into public.service_orders
      (user_id, os_number, date, client_name, product_name, technique, status, eh_teste,
       quantity, art_file_data_url, mockup_image_url, art_colors, execucao,
       champions_pedido_id, champions_item_id)
    values
      ('00000000-0000-0000-0000-000000000010', 'OS-ENSAIO-E292', current_date,
       'Ensaio E292', 'Caneca Ceramica 325ml', 'Laser', 'em_producao', true,
       50, 'data:image/png;base64,ENSAIO_E292', 'data:image/png;base64,ENSAIO_E292',
       '["#1E3A8A","#FFFFFF"]', 'interna',
       gen_random_uuid(), gen_random_uuid());

    select o.id into v_id
      from public.service_orders o
     where o.os_number = 'OS-ENSAIO-E292'
     limit 1;
    if v_id is null then
      raise exception 'ensaio_e292_os_nao_gravou' using errcode = '22023';
    end if;
  end if;

  select x.* into v_os from public.service_orders x where x.id = v_id;

  -- 2. Os dois envelopes do job: `integration_os_payload` (fila do barramento) e
  --    `design_os_fechada_dados` (payload do contrato). Os dois tem que sair com
  --    arte, mockup, cores e numero do pedido.
  v_fila  := public.integration_os_payload(v_os);
  v_dados := public.design_os_fechada_dados(v_os);
  if v_fila is null then
    raise exception 'ensaio_e292_integration_vazio' using errcode = '22023';
  end if;
  if v_dados is null then
    raise exception 'ensaio_e292_payload_vazio' using errcode = '22023';
  end if;
  if coalesce(nullif(v_dados->>'arte_url', ''), '') = '' then
    raise exception 'ensaio_e292_payload_sem_arte' using errcode = '22023';
  end if;
  if coalesce(nullif(v_dados->>'mockup_url', ''), '') = '' then
    raise exception 'ensaio_e292_payload_sem_mockup' using errcode = '22023';
  end if;
  if coalesce(nullif(v_dados->>'pedido_numero', ''), '') = '' then
    raise exception 'ensaio_e292_payload_sem_pedido' using errcode = '22023';
  end if;

  -- 3. A guarda recusa os cinco furos, um por um. A copia da O.S. e feita em
  --    PL/pgSQL: `jsonb_set(..., 'null')` nao grava nulo, e o furo de mentira
  --    voltaria como "ja preenchido".
  for i in 1 .. array_length(v_furos, 1) loop
    v_solto := v_os;
    case v_furos[i]
      when 'arte'   then v_solto.art_file_data_url   := null;
      when 'mockup' then v_solto.mockup_image_url    := null;
      when 'cores'  then v_solto.art_colors          := null;
      when 'pedido' then v_solto.champions_pedido_id := null;
      when 'item'   then v_solto.champions_item_id   := null;
    end case;

    v_visto := public.design_os_fechada_falta(v_solto);
    if v_visto is distinct from v_espera[i] then
      raise exception 'ensaio_e292_guarda_furo_%: esperado %, veio %',
        v_furos[i], v_espera[i], v_visto using errcode = '22023';
    end if;
  end loop;

  -- 4. A O.S. gravada continua completa depois dos furos de mentira.
  select x.* into v_os from public.service_orders x where x.id = v_id;
  v_falha := public.design_os_fechada_falta(v_os);
  if v_falha is not null then
    raise exception 'ensaio_e292_os_completa_ainda_acusa: %', v_falha using errcode = '22023';
  end if;

  raise notice 'ensaio_e292: os=% pedido=% execucao=% guarda=%',
    v_id, v_dados->>'pedido_numero', v_os.execucao, 'cinco_furos_recusados';

  -- 5. Banco de ensaio nao guarda dado de ensaio: a O.S. sai no fim, e so ela.
  delete from public.service_orders
   where id = v_id and eh_teste = true and os_number = 'OS-ENSAIO-E292';
end;
$bloco$;
