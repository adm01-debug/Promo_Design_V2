-- Ensaio de ponta do `os.fechada` com o Fast, sem ligar o Fast na producao.
--
-- POR QUE: a E292 so fecha quando um `os.fechada` real chegar ao Fast com arte e
-- cores e o Fast responder com o mesmo identificador. Ligar `evento_destinos`
-- direto em producao antes de o Fast estar no ar poe a trava no caminho de um
-- clique de aprovacao. Aqui nasce um ensaio descartavel: uma O.S. completa, os
-- dois envelopes que o job monta e a prova da guarda nos cinco furos.
--
-- NADA e apagado e NADA sai da maquina: nenhum `evento_destinos` e criado, entao
-- o gatilho de aprovacao segue registrando a falha em `evento_publicacao_falha`
-- como hoje. Reaplicar nao duplica O.S. nem dado.
--
-- Desfazer: supabase/rollbacks/20261231160000_ensaio_e292_chega_ao_fast_volta.sql

do $bloco$
declare
  v_id     uuid;
  v_os     public.service_orders;
  v_solto  public.service_orders;
  v_dados  jsonb;
  v_fila   jsonb;
  v_falha  text;
  v_furos  text[]    := array['arte','mockup','cores','pedido','item'];
  v_espera text[]    := array['arte_ausente','mockup_ausente','cores_ausentes',
                              'vinculo_champions_ausente','vinculo_item_ausente'];
  v_visto  text;
  i        integer;
begin
  -- 1. A O.S. de ensaio: completa (arte, mockup, cores e vinculo do Champions),
  --    como a E292 exige, e marcada `eh_teste`. So nasce se ainda nao existir.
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
       '["#1E3A8A","#FFFFFF"]', 'Frente, 1 cor',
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

  -- 2. O job do Fast monta o envelope da fila em `integration_os_payload` e o do
  --    barramento em `design_os_fechada_dados`. Os dois tem que sair com arte,
  --    mockup, cores e numero do pedido, senao a O.S. chega la pela metade.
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

  -- 3. A guarda recusa os cinco furos, um por um, com o motivo certo. A copia da
  --    O.S. e feita em PL/pgSQL, sem passar por jsonb: `jsonb_set(..., 'null')`
  --    nao grava nulo, e o furo de mentira voltaria como "ja preenchido".
  select x.* into v_solto from public.service_orders x where x.id = v_id;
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

  raise notice 'ensaio_e292: os=% pedido=% guarda=%',
    v_id, v_dados->>'pedido_numero', 'cinco_furos_recusados';
end;
$bloco$;
