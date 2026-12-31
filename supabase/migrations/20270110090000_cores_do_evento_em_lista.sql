-- =============================================================================
-- Cores do evento de fechamento da O.S. em lista (contrato `os.fechada@1`).
--
-- O QUE EXISTIA
--   `design_os_fechada_dados()` devolvia `cores` como o TEXTO de
--   `art_colors` (to_jsonb de texto), e o contrato pede lista de pelo menos um
--   item. O evento da O.S. sem cor preenchida era recusado pelo destino.
--
-- O QUE ESTA MIGRATION FAZ
--   `public.design_os_cores_em_lista(text)` -- `art_colors` e texto livre
--   separado por virgula; devolve um array JSON sem repetir e sem vazio, e
--   `null` quando nao ha cor. So leitura, sem efeito: e a funcao que a
--   `design_os_fechada_dados` e o tratador do pedido usam.
--
-- VOLTA: supabase/rollbacks/20270110090000_cores_do_evento_em_lista_volta.sql
-- =============================================================================

create or replace function public.design_os_cores_em_lista(_texto text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case
    when coalesce(btrim(_texto), '') = '' then null
    else coalesce((
      select jsonb_agg(c order by min_pos)
        from (
          select btrim(t.cor) as c, min(t.pos) as min_pos
            from unnest(string_to_array(_texto, ',')) with ordinality as t(cor, pos)
           where btrim(t.cor) <> ''
           group by btrim(t.cor)
        ) s
    ), null)
  end;
$$;

revoke all on function public.design_os_cores_em_lista(text) from public, anon, authenticated;
grant execute on function public.design_os_cores_em_lista(text) to service_role;
