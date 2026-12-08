-- Magic Up — banco de prompts gerenciável por organização.
--
-- A tela `/magicup/prompts` ("Banco de Prompts") nasceu somente-leitura: listava
-- o array `SAMPLE_PROMPTS` do código e o botão "Novo Prompt" apenas navegava para
-- o gerador, sem salvar nada. Esta tabela dá o backend que faltava, no mesmo
-- desenho de `magic_up_styles`: presets da org, editáveis e excluíveis, e os
-- templates de fábrica continuam no código como fallback.
--
-- Design:
--   * magic_up_prompts (1 linha por template da org). `title` é único por org
--     para evitar duplicata silenciosa na lista.
--   * `tags` é text[] com limite de 5 itens de até 24 caracteres.
--   * RLS fechado: membros da org (is_member_of) gerenciam os próprios prompts.

-- `CHECK` no Postgres nao aceita subquery (SQLSTATE 0A000), por isso a regra
-- de tamanho das tags vive numa funcao IMMUTABLE. `SET search_path = ''` evita
-- herdar o path do chamador dentro do CHECK.
CREATE OR REPLACE FUNCTION public.magic_up_tags_valid(tags text[])
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $fn$
  SELECT pg_catalog.cardinality(tags) <= 5
     AND NOT EXISTS (
       SELECT 1
       FROM pg_catalog.unnest(tags) AS t
       WHERE pg_catalog.char_length(t) = 0 OR pg_catalog.char_length(t) > 24
     );
$fn$;

REVOKE ALL ON FUNCTION public.magic_up_tags_valid(text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.magic_up_tags_valid(text[]) TO authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.magic_up_prompts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  category        text NOT NULL CHECK (char_length(category) BETWEEN 1 AND 40),
  title           text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 80),
  prompt          text NOT NULL CHECK (char_length(prompt) BETWEEN 3 AND 2000),
  tags            text[] NOT NULL DEFAULT '{}'::text[],
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_magic_up_prompts_org_title UNIQUE (organization_id, title),
  CONSTRAINT ck_magic_up_prompts_tags CHECK (public.magic_up_tags_valid(tags))
);

CREATE INDEX IF NOT EXISTS idx_magic_up_prompts_org_created
  ON public.magic_up_prompts (organization_id, created_at DESC);

ALTER TABLE public.magic_up_prompts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.magic_up_prompts FROM PUBLIC, anon;
GRANT ALL ON TABLE public.magic_up_prompts TO authenticated;
GRANT ALL ON TABLE public.magic_up_prompts TO service_role;

CREATE POLICY "Members can view own org magic up prompts"
  ON public.magic_up_prompts FOR SELECT TO authenticated
  USING (public.is_member_of(auth.uid(), organization_id));

CREATE POLICY "Members can insert own org magic up prompts"
  ON public.magic_up_prompts FOR INSERT TO authenticated
  WITH CHECK (public.is_member_of(auth.uid(), organization_id));

CREATE POLICY "Members can update own org magic up prompts"
  ON public.magic_up_prompts FOR UPDATE TO authenticated
  USING (public.is_member_of(auth.uid(), organization_id))
  WITH CHECK (public.is_member_of(auth.uid(), organization_id));

CREATE POLICY "Members can delete own org magic up prompts"
  ON public.magic_up_prompts FOR DELETE TO authenticated
  USING (public.is_member_of(auth.uid(), organization_id));

CREATE TRIGGER trg_magic_up_prompts_updated_at
  BEFORE UPDATE ON public.magic_up_prompts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
