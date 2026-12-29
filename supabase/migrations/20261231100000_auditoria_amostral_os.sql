-- =============================================================================
-- Auditoria amostral mensal de OS concluídas (checklist operacional do
-- docs/enterprise-audit-report.md, seção 5: "Mensal: auditoria amostral de 5%
-- das OSs concluídas vs. Trilha de Auditoria").
--
-- Hoje esse item depende de alguém lembrar de abrir o banco. Aqui ele vira
-- amostragem reprodutível + veredito:
--   * 5% das OS concluídas no mês anterior, sorteio determinístico por
--     organização e mês (hash do id), para poder ser refeito e conferido;
--   * cada OS amostrada é confrontada com status_audit_log: tem trilha? o
--     status gravado bate com o último registro da trilha? há registro de
--     trilha para transição que a OS não tem?
--   * o resultado fica em `os_auditoria_amostral` e o resumo do mês em
--     `os_auditoria_conformidade`.
--
-- Nada apaga dado. O run mensal é idempotente por (organização, competência):
-- rodar de novo no mesmo mês substitui a amostra daquele mês.
--
-- Este repo aplica DDL por PR (regra 8 do Fluxo Git). Até a aprovação do dono
-- a função existe mas o job NÃO é agendado: o `cron.schedule` está no fim,
-- comentado.
-- =============================================================================

create table if not exists public.os_auditoria_amostral (
  id                uuid primary key default gen_random_uuid(),
  competencia       date        not null,
  organization_id   uuid        not null references public.organizations (id) on delete cascade,
  service_order_id  uuid        not null references public.service_orders (id) on delete cascade,
  status_os         text        not null,
  ultimo_status_trilha text,
  tem_trilha        boolean     not null,
  status_bate       boolean     not null,
  divergencia       text,
  auditado_em       timestamptz not null default now()
);

create index if not exists os_auditoria_amostral_comp_org_idx
  on public.os_auditoria_amostral (competencia, organization_id);
create unique index if not exists os_auditoria_amostral_unico
  on public.os_auditoria_amostral (competencia, organization_id, service_order_id);

comment on table public.os_auditoria_amostral is
  'Uma linha por OS sorteada na amostra de 5% do mês. Guarda o veredito individual contra a trilha de auditoria.';

create table if not exists public.os_auditoria_conformidade (
  competencia      date        not null,
  organization_id  uuid        not null references public.organizations (id) on delete cascade,
  concluidas       int         not null,
  amostradas       int         not null,
  com_trilha       int         not null,
  sem_trilha       int         not null,
  divergentes      int         not null,
  pct_conformidade numeric(5,2),
  gerado_em        timestamptz not null default now(),
  primary key (competencia, organization_id)
);

comment on table public.os_auditoria_conformidade is
  'Resumo por organização e mês da auditoria amostral: quantas OS concluídas, quantas sorteadas, quantas conformes.';

-- -----------------------------------------------------------------------------
-- Sorteio + veredito. `p_competencia` é o primeiro dia do mês; aceita nulo e
-- então usa o mês anterior ao atual. `p_org` nulo = todas as organizações.
-- Determinístico: mesmo mês e mesma organização sorteiam as mesmas OS.
-- -----------------------------------------------------------------------------
drop function if exists public.auditoria_amostral_os(date, uuid);
create or replace function public.auditoria_amostral_os(
  p_competencia date default null,
  p_org         uuid default null
)
returns table (organizacao uuid, concluidas int, amostradas int,
               com_trilha int, sem_trilha int, divergentes int, pct_conformidade numeric)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_comp date := coalesce(
    date_trunc('month', p_competencia)::date,
    date_trunc('month', now() - interval '1 month')::date
  );
  v_fim  date := (date_trunc('month', coalesce(p_competencia, now())) + interval '1 month')::date;
  v_org  record;
begin
  for v_org in
    select distinct o.organization_id
      from public.service_orders o
     where o.status = 'entregue'
       and o.organization_id is not null
       and o.created_at >= v_comp
       and o.created_at <  v_fim
       and (p_org is null or o.organization_id = p_org)
  loop
    -- Recalcula o mês inteiro desta organização (idempotente).
    delete from public.os_auditoria_amostral a
     where a.competencia = v_comp and a.organization_id = v_org.organization_id;

    -- 5% no mínimo 1, e no máximo o total de concluídas do mês.
    insert into public.os_auditoria_amostral
      (competencia, organization_id, service_order_id, status_os,
       ultimo_status_trilha, tem_trilha, status_bate, divergencia)
    with concluidas as (
      select o.id, o.status
        from public.service_orders o
       where o.organization_id = v_org.organization_id
         and o.status = 'entregue'
         and o.created_at >= v_comp
         and o.created_at <  v_fim
    ), tamanho as (
      select greatest(1, ceil(count(*) * 0.05))::int as n from concluidas
    ), sorteio as (
      -- Ordem determinística por hash do id: o mesmo mês sorteia a mesma lista.
      select c.id, c.status,
             row_number() over (order by md5(c.id::text)) as pos
        from concluidas c
    ), trilha as (
      select s.service_order_id,
             (array_agg(s.new_status order by s.changed_at desc, s.id desc))[1] as ultimo
        from public.status_audit_log s
       where s.service_order_id in (select id from sorteio)
       group by s.service_order_id
    )
    select v_comp,
           v_org.organization_id,
           s.id,
           s.status,
           t.ultimo,
           (t.ultimo is not null),
           (t.ultimo is not null and t.ultimo = s.status),
           case
             when t.ultimo is null then 'sem_trilha'
             when t.ultimo is distinct from s.status then 'status_diverge:' || coalesce(t.ultimo, '-') || '!=' || s.status
             else null
           end
      from sorteio s
      cross join tamanho tam
      left join trilha t on t.service_order_id = s.id
     where s.pos <= tam.n;

    insert into public.os_auditoria_conformidade as k
      (competencia, organization_id, concluidas, amostradas, com_trilha, sem_trilha,
       divergentes, pct_conformidade, gerado_em)
    select v_comp,
           v_org.organization_id,
           (select count(*) from public.service_orders o
             where o.organization_id = v_org.organization_id
               and o.status = 'entregue'
               and o.created_at >= v_comp and o.created_at < v_fim)::int,
           count(*)::int,
           count(*) filter (where a.status_bate)::int,
           count(*) filter (where not a.tem_trilha)::int,
           count(*) filter (where a.tem_trilha and not a.status_bate)::int,
           case when count(*) = 0 then null
                else round(100.0 * count(*) filter (where a.status_bate) / count(*), 2)
           end,
           now()
      from public.os_auditoria_amostral a
     where a.competencia = v_comp and a.organization_id = v_org.organization_id
    on conflict (competencia, organization_id) do update
      set concluidas       = excluded.concluidas,
          amostradas       = excluded.amostradas,
          com_trilha       = excluded.com_trilha,
          sem_trilha       = excluded.sem_trilha,
          divergentes      = excluded.divergentes,
          pct_conformidade = excluded.pct_conformidade,
          gerado_em        = excluded.gerado_em;
  end loop;

  return query
    select c.organization_id as organizacao, c.concluidas, c.amostradas, c.com_trilha,
           c.sem_trilha, c.divergentes, c.pct_conformidade
      from public.os_auditoria_conformidade c
     where c.competencia = v_comp
       and (p_org is null or c.organization_id = p_org)
     order by c.organization_id;
end;
$$;

comment on function public.auditoria_amostral_os(date, uuid) is
  'Auditoria amostral mensal: sorteia 5% das OS entregues do mês (mín. 1), confronta com status_audit_log e grava o resumo. Determinístico e idempotente por (mês, organização).';

-- GRANT + RLS: dado de conformidade por organização; só service_role (cron e
-- edges) escreve. O app não lê nem escreve aqui.
alter table public.os_auditoria_amostral      enable row level security;
alter table public.os_auditoria_conformidade  enable row level security;
revoke all on public.os_auditoria_amostral, public.os_auditoria_conformidade from anon, authenticated;
grant all on public.os_auditoria_amostral, public.os_auditoria_conformidade to service_role;
revoke all on function public.auditoria_amostral_os(date, uuid) from public, anon, authenticated;
grant execute on function public.auditoria_amostral_os(date, uuid) to service_role;

-- -----------------------------------------------------------------------------
-- Agendamento: fica DESLIGADO até a aprovação do dono (DDL em produção por
-- PR). Quando aprovado, troque o comentário de volta:
--
--   select cron.schedule('os-auditoria-amostral-mensal', '0 6 1 * *',
--                        $$select public.auditoria_amostral_os()$$);
--
-- (dia 1 de cada mês às 06:00 UTC = 03:00 BRT, apurando o mês anterior)
-- -----------------------------------------------------------------------------