-- VOLTA de 20270105100000_barramento_despacha_sozinho.sql
--
-- Desfaz o despacho automatico. O que volta ao estado de antes:
--   * o job `eventos-despachante-1min` deixa de existir (a edge fica publicada,
--     mas ninguem a chama — exatamente como estava antes);
--   * as duas funcoes de conferencia e de assinatura deixam de existir.
--
-- O que NAO e apagado de proposito:
--   * a linha em `private.barramento_segredos` e o segredo `promo_eventos_cron_secret`
--     no Vault FICAM. Apagar o segredo derrubaria qualquer consumidor que ja o use,
--     e uma chave orfa no Vault nao faz nada sozinha. Se a ordem for apagar de vez,
--     rode a mao (e com a edge eventos-despachante ja sem uso):
--       DELETE FROM vault.secrets WHERE name = 'promo_eventos_cron_secret';
--       DELETE FROM private.barramento_segredos WHERE nome = 'promo_eventos_cron_secret';

select cron.unschedule(jobid) from cron.job where jobname = 'eventos-despachante-1min';

drop function if exists public.barramento_assinar(text, text);
drop function if exists public.barramento_ligar_despacho();
