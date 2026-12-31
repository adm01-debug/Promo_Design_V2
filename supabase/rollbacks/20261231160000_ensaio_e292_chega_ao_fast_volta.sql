-- Volta do ensaio da E292. Roda depois de apagar o que o ensaio criou e ANTES de
-- a migration sair do repositorio: aqui so se desfaz o que o ensaio tocou, e ele
-- so cria a O.S. marcada `eh_teste`. Nada de DROP TABLE nem DELETE de historico.
--
-- A O.S. `OS-ENSAIO-E292` e dado de ensaio (eh_teste = true): sai junto, e so ela.

delete from public.service_orders
 where os_number = 'OS-ENSAIO-E292'
   and eh_teste = true;