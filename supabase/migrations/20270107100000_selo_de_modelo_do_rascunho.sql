-- O selo "modelo" mora em editor_state.meta.isTemplate. A partir da PR #420 a
-- lista de rascunhos passou a trazer colunas explicitas (sem o editor_state,
-- que carrega o logo em base64) e o selo passou a ser calculado sobre `null`:
-- a tela Templates mostrava "Nenhum modelo salvo" mesmo com modelos gravados.
-- A coluna abaixo e aditiva: editor_state continua sendo a fonte da verdade e
-- o trigger o espelha.
ALTER TABLE public.mockup_drafts
  ADD COLUMN IF NOT EXISTS is_template boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.mockup_drafts.is_template IS
  'Espelho de editor_state.meta.isTemplate; mantido pelo trigger trg_mockup_drafts_is_template.';

CREATE OR REPLACE FUNCTION public.tg_mockup_drafts_is_template()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.is_template := COALESCE((NEW.editor_state -> 'meta' ->> 'isTemplate')::boolean, false);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_mockup_drafts_is_template ON public.mockup_drafts;
CREATE TRIGGER trg_mockup_drafts_is_template
  BEFORE INSERT OR UPDATE ON public.mockup_drafts
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_mockup_drafts_is_template();

UPDATE public.mockup_drafts
   SET is_template = COALESCE((editor_state -> 'meta' ->> 'isTemplate')::boolean, false)
 WHERE is_template IS DISTINCT FROM COALESCE((editor_state -> 'meta' ->> 'isTemplate')::boolean, false);
