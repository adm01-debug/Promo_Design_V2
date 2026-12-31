-- Volta da 20270110090000_cores_do_evento_em_lista.sql.
--
-- Remove so a funcao de leitura `design_os_cores_em_lista(text)`. Quem a usa
-- (`design_os_fechada_dados` e o tratador do pedido) precisa voltar antes,
-- pelos desfazers das migrations que a chamam.
begin;
drop function if exists public.design_os_cores_em_lista(text);
commit;
