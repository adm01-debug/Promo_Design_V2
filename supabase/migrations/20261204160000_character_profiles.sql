-- Character Studio: personagens de marca por organizacao.
--
-- Antes desta tabela os personagens viviam apenas em
-- `localStorage["character-studio-characters"]` (use-character-profiles.ts):
-- sumiam ao trocar de navegador, nao eram compartilhados dentro da organizacao
-- e nao sobreviviam a limpeza de cache. A tabela torna o perfil um dado da
-- organizacao, no mesmo padrao de RLS de dam_collections (is_member_of) e com
-- a mesma matriz de papeis que pode criar/editar conteudo de marca.

CREATE TABLE IF NOT EXISTS public.character_profiles (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name            text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  avatar          text NOT NULL DEFAULT '',
  style           text NOT NULL DEFAULT 'professional',
  traits          text[] NOT NULL DEFAULT '{}',
  outfits         text[] NOT NULL DEFAULT '{}',
  poses           text[] NOT NULL DEFAULT '{}',
  favorite        boolean NOT NULL DEFAULT false,
  created_by      uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_character_profiles_org_created
  ON public.character_profiles (organization_id, created_at DESC);

ALTER TABLE public.character_profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.character_profiles FROM PUBLIC, anon;

-- Sem GRANT a RLS nunca chega a ser avaliada e a tela fica vazia para todos.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.character_profiles TO authenticated;
GRANT ALL ON public.character_profiles TO service_role;

CREATE POLICY "Members select character profiles"
  ON public.character_profiles FOR SELECT TO authenticated
  USING (public.is_member_of(auth.uid(), organization_id));

CREATE POLICY "Editors insert character profiles"
  ON public.character_profiles FOR INSERT TO authenticated
  WITH CHECK (
    public.is_member_of(auth.uid(), organization_id)
    AND public.has_any_role(auth.uid(), organization_id, ARRAY['owner','admin','designer']::public.app_role[])
  );

CREATE POLICY "Editors update character profiles"
  ON public.character_profiles FOR UPDATE TO authenticated
  USING (
    public.is_member_of(auth.uid(), organization_id)
    AND public.has_any_role(auth.uid(), organization_id, ARRAY['owner','admin','designer']::public.app_role[])
  );

CREATE POLICY "Editors delete character profiles"
  ON public.character_profiles FOR DELETE TO authenticated
  USING (
    public.is_member_of(auth.uid(), organization_id)
    AND public.has_any_role(auth.uid(), organization_id, ARRAY['owner','admin','designer']::public.app_role[])
  );

-- Verificacao pos-aplicacao: RLS ligada, 4 policies, e nenhum privilegio para anon.
DO $verif$
DECLARE
  v_rls boolean;
  v_policies int;
  v_anon boolean;
BEGIN
  SELECT relrowsecurity INTO v_rls FROM pg_class WHERE oid = 'public.character_profiles'::regclass;
  IF NOT v_rls THEN RAISE EXCEPTION 'character_profiles sem RLS'; END IF;

  SELECT count(*) INTO v_policies FROM pg_policies
   WHERE schemaname = 'public' AND tablename = 'character_profiles';
  IF v_policies < 4 THEN
    RAISE EXCEPTION 'character_profiles com % policies, esperado 4', v_policies;
  END IF;

  SELECT has_table_privilege('anon', 'public.character_profiles', 'SELECT') INTO v_anon;
  IF v_anon THEN RAISE EXCEPTION 'anon ainda le character_profiles'; END IF;
END
$verif$;
