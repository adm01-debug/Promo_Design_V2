-- E144: a arte enviada fica guardada como chegou. Arte nova e arquivo novo.
--
-- Toda tela ja envia para um caminho novo, e nenhuma funcao grava por cima nessas duas pastas.
-- O bucket videos fica fora.

DROP POLICY IF EXISTS "Owner can update own art files" ON storage.objects;
DROP POLICY IF EXISTS "Designers+ can update assets bucket" ON storage.objects;

CREATE OR REPLACE FUNCTION public.arte_enviada_nao_muda()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  -- `version` muda a cada conteudo gravado; metadado e data de acesso podem mudar.
  IF OLD.bucket_id IN ('art-uploads', 'assets')
     AND (NEW.bucket_id, NEW.name, NEW.version) IS DISTINCT FROM (OLD.bucket_id, OLD.name, OLD.version)
  THEN
    RAISE EXCEPTION 'A arte enviada nao e trocada nem movida: envie um arquivo novo'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.arte_enviada_nao_muda() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER arte_enviada_nao_muda
  BEFORE UPDATE ON storage.objects
  FOR EACH ROW EXECUTE FUNCTION public.arte_enviada_nao_muda();
