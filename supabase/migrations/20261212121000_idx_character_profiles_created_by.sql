-- character_profiles.created_by referencia auth.users(id) ON DELETE SET NULL,
-- mas nao tem indice que cubra a coluna. Sem ele, apagar um usuario (ou
-- qualquer operacao que propague o FK) varre a tabela inteira.
-- O FK de organization_id ja e coberto por idx_character_profiles_org_created.
create index if not exists idx_character_profiles_created_by
  on public.character_profiles (created_by);