-- E292 (parte 1 de 2): faz o barramento do Design DESPACHAR sozinho.
--
-- O QUE MEDI NA PRODUCAO em 30/12 (so leitura):
--   1. cron.job: NENHUM job chama `eventos-despachante`. Existem o
--      `integration-dispatcher-every-minute` (a fila velha) e o
--      `os-webhook-dispatcher-every-minute` (que so marca `dead`), e nada mais.
--   2. `evento_destinos` = 0 linhas, `outbox` = 0 linhas, `evento_inbox` = 0 linhas.
--   Ou seja: a edge do despachante esta publicada, mas ninguem a chama. Mesmo que o
--   destino seja cadastrado e a O.S. feche, o evento entra na `outbox` e FICA PARADO.
--
-- O QUE ESTA MIGRATION FAZ:
--   a) agenda o `eventos-despachante` de minuto em minuto (o mesmo padrao do
--      Finance/Supply/Champions: pg_cron + pg_net);
--   b) cria as duas pecas da chave: o valor em `private.barramento_segredos` e o
--      MESMO valor no Vault com o nome que a edge le (`promo_eventos_cron_secret`);
--   c) cria a funcao `barramento_ligar_despacho()` que confere, pelo comportamento,
--      que o despacho funciona — e se recusa a dizer que esta tudo certo quando nao esta;
--   d) cria `barramento_assinar(p_timestamp, p_corpo)` para o dono assinar um evento
--      na mao ao testar um recebedor sem expor a senha em lugar nenhum.
--
-- SEGREDO: o valor e gerado no banco e nunca aparece em codigo, log ou resposta.
-- Nem esta migration nem a funcao de conferencia devolvem o valor. A copia fica em
-- `private.barramento_segredos` so para o cron montar o `x-cron-secret` do pg_net
-- (o cron NAO le o schema `vault`); a de `vault.secrets` e a que a edge le. As duas
-- nascem com o mesmo valor aqui, entao nao ha passo manual de copiar e colar.
--
-- O QUE ESTA MIGRATION NAO FAZ (e por que):
--   * Nao cadastra o destino: a URL do recebedor e o segredo combinado com o Fast
--     sao ato dos donos dos dois sistemas. Ver `evento_destinos` e a PR #474.
--   * Nao mexe em quem pode chamar as funcoes do fluxo de O.S. (`tg_os_integration_enqueue`
--     e as do barramento continuam com o mesmo grant de antes).
--
-- VOLTA: ver supabase/rollbacks/20270105100000_barramento_despacha_sozinho.sql
-- REGRA 8: pg_cron/pg_net e segredo em producao — a PR fica aberta para o dono.

-- pg_cron: e o agendador do Supabase; em banco vazio/CI a extensao fica fora da
-- lista publicada (supabase/config.toml) e a criacao e recusada — o job entao nao
-- existe ali, e esta migration vira so codigo, sem efeito. O bloco do job trata isso.
do $extensao$
begin
  create extension if not exists pg_cron;
exception
  when insufficient_privilege then
    raise notice 'barramento: sem permissao para pg_cron neste banco; o job nao sera agendado aqui';
end
$extensao$;

create extension if not exists pg_net with schema extensions;

-- ---------------------------------------------------------------------------
-- 0. Mede o defeito NO BANCO em que esta rodando. Em banco vazio (CI) o job
--    ainda nao existe e a medicao nao se aplica; em producao, se o job ja
--    existisse, nada aqui seria conserto de verdade — e melhor parar e revisar.
-- ---------------------------------------------------------------------------
do $medir$
declare
  v_ja_agendado boolean;
begin
  if to_regclass('cron.job') is null then
    raise notice 'barramento: sem pg_cron neste banco; medicao do defeito nao se aplica';
    return;
  end if;

  select exists (
    select 1 from cron.job j
     where j.jobname = 'eventos-despachante-1min'
        or j.command ilike '%/functions/v1/eventos-despachante%'
  ) into v_ja_agendado;

  if v_ja_agendado then
    raise exception 'MEDICAO CONTRARIA: o despachante do barramento JA esta agendado. '
                    'Este defeito nao existe aqui; revise a PR antes de aplicar.';
  end if;

  raise notice 'barramento: medido — nenhum job chama eventos-despachante. Aplicando.';
end
$medir$;

-- ---------------------------------------------------------------------------
-- 1. Chaves: valor gerado aqui, as duas copias pelo mesmo caminho.
-- ---------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;

create table if not exists private.barramento_segredos (
  nome        text primary key,
  valor       text not null,
  criado_em   timestamptz not null default now()
);
revoke all on table private.barramento_segredos from public, anon, authenticated;

do $chave$
declare
  v_nome  text := 'promo_eventos_cron_secret';
  v_valor text;
begin
  select valor into v_valor from private.barramento_segredos where nome = v_nome;

  if v_valor is null and exists (
    select 1 from vault.secrets s where s.name = v_nome
  ) then
    -- Ja existe no Vault (outra origem): copia para o private em vez de trocar a
    -- chave por baixo de quem ja configurou a edge com ela.
    select decrypted_secret into v_valor
      from vault.decrypted_secrets where name = v_nome limit 1;
    v_valor := coalesce(nullif(split_part(v_valor, '"ativa":"', 2), ''), v_valor);
    v_valor := coalesce(nullif(split_part(v_valor, '"ativa": "', 2), ''), v_valor);
    v_valor := replace(split_part(v_valor, '"', 1), ' ', '');

    insert into private.barramento_segredos (nome, valor)
    values (v_nome, v_valor)
    on conflict (nome) do nothing;
  end if;

  if v_valor is null then
    v_valor := encode(extensions.gen_random_bytes(32), 'hex');

    insert into private.barramento_segredos (nome, valor) values (v_nome, v_valor);

    if exists (select 1 from vault.secrets s where s.name = v_nome) then
      perform vault.update_secret(
        (select s.id from vault.secrets s where s.name = v_nome limit 1),
        v_valor, v_nome);
    else
      perform vault.create_secret(
        v_valor, v_nome, 'Cron do despachante do barramento (x-cron-secret da edge eventos-despachante)');
    end if;
  end if;

  if length(v_valor) < 32 then
    raise exception 'chave do cron curta demais (% caracteres)', length(v_valor);
  end if;
end
$chave$;

-- ---------------------------------------------------------------------------
-- 2. O job que chama a edge de minuto em minuto.
-- ---------------------------------------------------------------------------
do $agendar$
begin
  if to_regclass('cron.job') is null then
    raise notice 'barramento: sem pg_cron aqui; o despacho automatico so e agendado onde o agendador existe (producao)';
    return;
  end if;

  perform cron.unschedule(jobid) from cron.job where jobname = 'eventos-despachante-1min';

  perform cron.schedule(
    'eventos-despachante-1min',
    '* * * * *',
    $cron$
    select net.http_post(
      url     := 'https://fygxlswpkjtjpcefjfty.supabase.co/functions/v1/eventos-despachante',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-secret', (select valor from private.barramento_segredos where nome = 'promo_eventos_cron_secret')
      ),
      body    := '{}'::jsonb,
      timeout_milliseconds := 60000
    );
    $cron$
  );
end
$agendar$;

-- ---------------------------------------------------------------------------
-- 3. Conferir pelo comportamento, nao pelo agendamento.
--
--    "O job esta agendado" nao prova nada: pode estar chamando com a chave errada,
--    o que responde 401 e o evento continua parado. Esta funcao olha o resultado
--    das ultimas chamadas do pg_net e so diz `ligado` quando as respostas recentes
--    sao 2xx. Sem chamada recente, diz `aguardando` — nunca `ligado` por suposicao.
-- ---------------------------------------------------------------------------
create or replace function public.barramento_ligar_despacho()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $funcao$
declare
  v_agendado   boolean;
  v_ultima     timestamptz;
  v_desde     interval;
  v_respostas  jsonb;
  v_ok         int;
  v_total      int;
  v_pendentes  int;
  v_estado     text;
begin
  if auth.uid() is not null and not public.is_any_org_admin(auth.uid()) then
    raise exception 'permissao negada: requer owner ou admin' using errcode = '42501';
  end if;

  if to_regclass('cron.job') is null then
    return jsonb_build_object(
      'estado', 'sem_agendador',
      'job_agendado', false,
      'o_que_falta', 'este banco nao tem pg_cron: o despacho automatico nao roda aqui (so em producao)'
    );
  end if;

  select exists (
    select 1 from cron.job j where j.jobname = 'eventos-despachante-1min' and j.active
  ) into v_agendado;

  if to_regclass('net._http_response') is null then
    return jsonb_build_object(
      'estado', case when v_agendado then 'aguardando' else 'sem_job' end,
      'job_agendado', v_agendado,
      'o_que_falta', 'o pg_net nao esta instalado aqui: nao ha resposta de chamada para conferir'
    );
  end if;

  select max(r.created) into v_ultima
    from net._http_response r
   where r.created > now() - interval '10 minutes';
  v_desde := now() - v_ultima;

  select coalesce(jsonb_agg(jsonb_build_object('status', r.status_code, 'em', r.created)
                            order by r.created desc), '[]'::jsonb),
         count(*) filter (where r.status_code between 200 and 299),
         count(*)
    into v_respostas, v_ok, v_total
    from net._http_response r
   where r.created > now() - interval '10 minutes';

  -- Mesma regra da view `evento_fila_saude`: 'pendente', 'erro' e 'enviando' nao
  -- chegaram; 'entregue' saiu; 'morto' tambem conta, porque parou de tentar.
  select count(*) into v_pendentes
    from public.outbox_entregas e
   where e.status in ('pendente', 'erro', 'enviando', 'morto');

  v_estado := case
    when not v_agendado then 'sem_job'
    when v_total = 0 then 'aguardando'
    when v_ok = 0 then 'chamando_sem_sucesso'
    else 'ligado'
  end;

  return jsonb_build_object(
    'estado', v_estado,
    'job_agendado', v_agendado,
    'ultima_chamada_em', v_ultima,
    'ha_quanto_tempo', v_desde::text,
    'respostas_recentes', v_respostas,
    'eventos_sem_entrega', v_pendentes,
    'o_que_falta', case v_estado
      when 'sem_job' then 'o job eventos-despachante-1min nao esta ativo: reaplicar a migration 20270105100000'
      when 'aguardando' then 'o job acabou de ser criado: conferir de novo em 2 minutos'
      when 'chamando_sem_sucesso' then 'a edge recusa a chamada (nenhuma resposta 2xx nos ultimos 10 min): conferir o ultimo status em respostas_recentes e se a chave do Vault promo_eventos_cron_secret e a mesma que a edge usa (PROMO_EVENTOS_CRON_SECRET)'
      else case when v_pendentes > 0
             then 'o despacho funciona, mas ' || v_pendentes || ' evento(s) nao tem destino entregue: conferir evento_destinos'
             else 'nada pendente'
           end
    end
  );
end
$funcao$;

revoke all on function public.barramento_ligar_despacho() from public, anon;
grant execute on function public.barramento_ligar_despacho() to authenticated, service_role;

comment on function public.barramento_ligar_despacho() is
  'E292: diz se o barramento do Design despacha sozinho, olhando as respostas reais do pg_net (nao o agendamento). Devolve estado, ultima chamada, respostas recentes, eventos sem entrega e o que falta. Nao devolve segredo.';

-- ---------------------------------------------------------------------------
-- 4. Assinar um evento na mao, para testar um recebedor sem espalhar senha.
--    Mesmo dialeto que o despachante manda: sha256=HMAC(segredo, "<timestamp>.<corpo>").
-- ---------------------------------------------------------------------------
create or replace function public.barramento_assinar(p_timestamp text, p_corpo text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $funcao$
declare
  v_valor text;
begin
  if auth.uid() is not null and not public.is_any_org_admin(auth.uid()) then
    raise exception 'permissao negada: requer owner ou admin' using errcode = '42501';
  end if;
  if p_timestamp is null or p_timestamp !~ '^[0-9]{10,}$' then
    raise exception 'timestamp_invalido' using errcode = '22023';
  end if;
  if p_corpo is null then
    raise exception 'corpo_obrigatorio' using errcode = '22023';
  end if;

  select valor into v_valor from private.barramento_segredos where nome = 'promo_eventos_cron_secret';
  if v_valor is null then
    raise exception 'sem_chave: reaplicar a migration 20270105100000';
  end if;

  return 'sha256=' || encode(extensions.hmac(p_timestamp || '.' || p_corpo, v_valor, 'sha256'), 'hex');
end
$funcao$;

revoke all on function public.barramento_assinar(text, text) from public, anon;
grant execute on function public.barramento_assinar(text, text) to authenticated, service_role;

comment on function public.barramento_assinar(text, text) is
  'E292: assina um evento com a chave de destino, no mesmo dialeto do despachante (sha256=HMAC(chave, "timestamp.corpo")). Serve para testar um recebedor sem expor a chave. Nunca devolve a chave.';
