-- E144: a arte enviada fica guardada.
--
-- Excluir arquiva a linha, e o arquivo fica no armazenamento. Nenhuma tela apaga arquivo, e o
-- envio nao depende disto. Manutencao segue com a chave de servico.

DROP POLICY IF EXISTS "Owner can delete own art files" ON storage.objects;
DROP POLICY IF EXISTS "Admins+ can delete from assets bucket" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete from videos bucket" ON storage.objects;
