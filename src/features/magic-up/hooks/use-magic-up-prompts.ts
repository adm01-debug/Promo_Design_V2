import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useOrganizations } from "@/hooks/use-organization";

export const MAGIC_UP_PROMPT_LIMIT = 200;
export const PROMPT_TAG_LIMIT = 5;

export interface MagicUpPrompt {
  id: string;
  organization_id: string;
  category: string;
  title: string;
  prompt: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface MagicUpPromptInput {
  category: string;
  title: string;
  prompt: string;
  tags?: string[];
}

const TITLE_MIN = 3;
const TITLE_MAX = 80;
const PROMPT_MIN = 3;
const PROMPT_MAX = 2000;
const TAG_MAX = 24;
const CATEGORY_MAX = 40;

/** "Corporativo, mesa , , premium" -> ["Corporativo"] no campo, ["mesa","premium"] nas tags. */
export function normalizeTags(input: string[] | string | undefined): string[] {
  const parts = Array.isArray(input) ? input : (input ?? "").split(",");
  const seen = new Set<string>();
  for (const raw of parts) {
    const tag = raw.trim().replace(/^#/, "").slice(0, TAG_MAX);
    if (tag.length === 0) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (seen.size === PROMPT_TAG_LIMIT) break;
  }
  return Array.from(seen);
}

function validate(input: MagicUpPromptInput) {
  const title = input.title.trim();
  const prompt = input.prompt.trim();
  const category = input.category.trim();
  if (category.length === 0 || category.length > CATEGORY_MAX) {
    throw new Error(`Categoria obrigat?ria (m?ximo de ${CATEGORY_MAX} caracteres)`);
  }
  if (title.length < TITLE_MIN || title.length > TITLE_MAX) {
    throw new Error(`T?tulo deve ter entre ${TITLE_MIN} e ${TITLE_MAX} caracteres`);
  }
  if (prompt.length < PROMPT_MIN || prompt.length > PROMPT_MAX) {
    throw new Error(`Prompt deve ter entre ${PROMPT_MIN} e ${PROMPT_MAX} caracteres`);
  }
  return { category, title, prompt, tags: normalizeTags(input.tags) };
}

/**
 * Banco de prompts do Magic Up por organiza??o.
 *
 * A tela listava s? os templates fixos de `SAMPLE_PROMPTS` (que continuam como
 * fallback de leitura); aqui ficam os prompts que o time cria, edita e exclui.
 */
export function useMagicUpPrompts() {
  const qc = useQueryClient();
  const { currentOrgId } = useOrganizations();
  const queryKey = ["magic-up-prompts", currentOrgId] as const;
  const enabled = Boolean(currentOrgId);

  const list = useQuery({
    queryKey,
    enabled,
    queryFn: async (): Promise<MagicUpPrompt[]> => {
      if (!currentOrgId) throw new Error("missing_scope");
      const { data, error } = await supabase
        .from("magic_up_prompts")
        .select("*")
        .eq("organization_id", currentOrgId)
        .order("created_at", { ascending: false })
        .limit(MAGIC_UP_PROMPT_LIMIT);
      if (error) throw error;
      return (data ?? []) as MagicUpPrompt[];
    },
  });

  const create = useMutation({
    mutationFn: async (input: MagicUpPromptInput) => {
      if (!currentOrgId) throw new Error("Organiza??o ausente");
      const payload = validate(input);
      const { data, error } = await supabase
        .from("magic_up_prompts")
        .insert({ organization_id: currentOrgId, ...payload })
        .select()
        .single();
      if (error) throw error;
      return data as MagicUpPrompt;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey }),
  });

  const update = useMutation({
    mutationFn: async (input: { id: string; patch: Partial<MagicUpPromptInput> }) => {
      const current = (list.data ?? []).find((p) => p.id === input.id);
      const payload = validate({
        category: input.patch.category ?? current?.category ?? "",
        title: input.patch.title ?? current?.title ?? "",
        prompt: input.patch.prompt ?? current?.prompt ?? "",
        tags: input.patch.tags ?? current?.tags ?? [],
      });
      const { error } = await supabase.from("magic_up_prompts").update(payload).eq("id", input.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("magic_up_prompts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey }),
  });

  return {
    prompts: list.data ?? [],
    isLoading: list.isLoading,
    isError: list.isError,
    error: list.error,
    refetch: list.refetch,
    create,
    update,
    remove,
  };
}
