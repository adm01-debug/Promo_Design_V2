-- Volta de 20270107100000. So desfaz o que ela criou; nenhum dado de
-- editor_state e tocado.
DROP TRIGGER IF EXISTS trg_mockup_drafts_is_template ON public.mockup_drafts;
DROP FUNCTION IF EXISTS public.tg_mockup_drafts_is_template();
ALTER TABLE public.mockup_drafts DROP COLUMN IF EXISTS is_template;
