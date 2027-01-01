-- Volta da 20270111100000_os_do_pedido_formalizado.sql (E603).
--
-- Desfaz SO o que esta migration criou: remove o tratador do sistema e a
-- abertura automatica de O.S. por item do pedido. Nada e apagado do trabalho
-- que ja aconteceu: as O.S. abertas pela rotina continuam existindo com o
-- pedido nos vinculos (a tela continua mostrando), e os eventos de
-- `os.fechada` ja publicados na outbox nao mudam.
--
-- `design_os_fechada_dados` NAO e tocada aqui: a versao com `cores` em lista
-- vem da 20270112100000, e a volta dela restaura a versao da main. Rodando
-- esta volta e depois a da 20270112100000, o banco fica igual ao que esta no ar.
begin;

drop function if exists public.design_os_dos_itens_do_pedido(uuid);
drop function if exists public.eventos_tratador_do_sistema(uuid);

commit;
