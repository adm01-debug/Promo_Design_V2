-- Volta da 20270105110000_arte_ausente_nao_fica_perdida.sql.
-- Desfaz so esta migration: a regra do gatilho de falha (20261231230000) fica.
drop trigger if exists trg_os_fechada_arte_chegou on public.service_orders;
drop function if exists public.tg_os_fechada_arte_chegou();
drop function if exists public.design_os_fechada_tentar_publicar(uuid);
