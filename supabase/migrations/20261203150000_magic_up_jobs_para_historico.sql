-- Defeito 1.1 da auditoria de 2026-11-28: nada gravava em `magicup_history` desde a
-- remocao do mock (PRs #122/#123). O worker da fila (edge `magic-up-jobs`) atualiza
-- `magic_up_jobs` com a service_role, entao o trigger e quem leva o resultado para o
-- historico/favoritos do usuario. Roda como owner da tabela (bypassa RLS), por isso o
-- insert e feito com organization_id herdado do job.
CREATE OR REPLACE FUNCTION public.fn_magic_up_job_para_historico()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'done' AND NEW.result_image_url IS NOT NULL THEN
    INSERT INTO public.magicup_history (
      user_id,
      organization_id,
      prompt,
      image_url,
      product_name,
      product_sku,
      style
    ) VALUES (
      NEW.user_id,
      NEW.organization_id,
      NEW.prompt,
      NEW.result_image_url,
      NEW.product_name,
      NEW.product_sku,
      NEW.style
    );
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_magic_up_job_para_historico() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_magic_up_jobs_para_historico ON public.magic_up_jobs;
CREATE TRIGGER trg_magic_up_jobs_para_historico
AFTER UPDATE OF status ON public.magic_up_jobs
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'done')
EXECUTE FUNCTION public.fn_magic_up_job_para_historico();