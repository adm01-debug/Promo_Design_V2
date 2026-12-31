-- Ensaio de ponta do `os.fechada` com o Fast, sem ligar o Fast na producao.
--
-- POR QUE: a E292 so fecha quando um `os.fechada` real chegar ao Fast com arte e
-- cores e o Fast responder com o mesmo identificador. Ligar `evento_destinos`
-- direto em producao antes de o Fast estar no ar poe a trava no caminho de um
-- clique de aprovacao real. Aqui nasce um ensaio descartavel: uma O.S. completa,
-- o mesmo payload que o `os.fechada` carrega e a prova da guarda nos cinco furos.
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
  v_dados  jsonb;
  v_fila   jsonb;
  v_falha  text;
  v_furos  text[] := array['arte','mockup','cores','pedido','item'];
  v_espera text[] := array['arte_ausente','mockup_ausente','cores_ausentes',
                           'vinculo_champions_ausente','vinculo_item_ausente'];
  v_visto  text;
  i        integer;
begin
  -- 1. A O.S. de ensaio: completa (arte, mockup, cores e vinculo do Champions),
  --    como a E292 exige, e marcada `eh_teste`. So nasce se ainda nao existir.
  select o.id into v_id
    from public.service_orders o
   where o.os_number = 'OS-ENSAIO-E292' limit 1;
  if v_id is null then
    insert into public.service_orders
      (user_id, os_number, client_name, product_name, technique, status, eh_teste,
       quantity, art_file_data_url, mockup_image_url, art_colors, execucao,
       champions_pedido_id, champions_item_id)
    values
      ('00000000-0000-0000-0000-000000000010', 'OS-ENSAIO-E292',
       'Ensaio E292', 'Caneca Ceramica 325ml', 'Laser', 'em_producao', true,
       50, 'data:image/png;base64,ENSAIO_E292', 'data:image/png;base64,ENSAIO_E292',
       '["#1E3A8A","#FFFFFF"]', 'Frente, 1 cor',
       gen_random_uuid(), gen_random_uuid())
    returning o.id into v_id;
  end if;

  select o into v_os from public.service_orders o where o.id = v_id;

  -- 2. O payload do contrato sai inteiro. Se algum campo faltar, o ensaio nao
  --    vale: falha aqui, e nao em silencio.
  v_dados := public.design_os_fechada_dados(v_os);
  if v_dados is null then
    raise exception 'ensaio_e292_payload_vazio' using errcode = '22023';
  end if;
  if coalesce(nullif(v_dados->>'arte_url', ''), '') = '' then
    raise exception 'ensaio_e292_payload_sem_arte: %', v_dados using errcode = '22023';
  end if;
  if coalesce(nullif(v_dados->>'mockup_url', ''), '') = '' then
    raise exception 'ensaio_e292_payload_sem_mockup: %', v_dados using errcode = '22023';
  end if;
  if coalesce(jsonb_array_length(v_dados->'cores'), 0) = 0 then
    raise exception 'ensaio_e292_payload_sem_cores: %', v_dados using errcode = '22023';
  end if;
  if coalesce(nullif(v_dados->>'pedido_numero', ''), '') = '' then
    raise exception 'ensaio_e292_payload_sem_pedido: %', v_dados using errcode = '22023';
  end if;

  -- 3. O job do Fast usa outro montador (`integration_os_payload`): ele tambem
  --    precisa sair com as cores, senao a O.S. chega la sem o que gravar.
  v_fila := public.integration_os_payload(v_os);
  if v_fila is null or (v_fila->'dados') is null then
    raise exception 'ensaio_e292_integration_vazio' using errcode = '22023';
  end if;
  if coalesce(jsonb_array_length(v_fila->'dados'->'cores'), 0) = 0 then
    raise exception 'ensaio_e292_integration_sem_cores: %', v_fila using errcode = '22023';
  end if;

  -- 4. A guarda recusa os cinco furos, um por um, com o motivo certo. Cada furo
  --    e testado num registro em memoria e a O.S. nunca e alterada.
  for i in 1 .. array_length(v_furos, 1) loop
    v_os := jsonb_populate_record(v_os, jsonb_build_object(
      'art_file_data_url',  case when v_furos[i] = 'arte'   then null else v_os.art_file_data_url end,
      'mockup_image_url',   case when v_furos[i] = 'mockup' then null else v_os.mockup_image_url end,
      'art_colors',         case when v_furos[i] = 'cores'  then null else v_os.art_colors end,
      'champions_pedido_id',case when v_furos[i] = 'pedido' then null else v_os.champions_pedido_id end,
      'champions_item_id',  case when v_furos[i] = 'item'   then null else v_os.champions_item_id end));
    v_visto := public.design_os_fechada_falta(v_os);
    if v_visto is distinct from v_espera[i] then
      raise exception 'ensaio_e292_guarda_furo_%: esperado %, veio %', v_furos[i], v_espera[i], v_visto
        using errcode = '22023';
    end if;
  end loop;

  -- 5. A O.S. real continua completa depois dos furos de mentira.
  select o into v_os from public.service_orders o where o.id = v_id;
  v_falha := public.design_os_fechada_falta(v_os);
  if v_falha is not null then
    raise exception 'ensaio_e292_os_completa_ainda_acusa: %', v_falha using errcode = '22023';
  end if;

  raise notice 'ensaio_e292 pronto: os=% cores=% pedido=% guarda=%',
    v_id, v_dados->'cores', v_dados->>'pedido_numero', 'cinco_furos_recusados';
end;
$bloco$;