import { useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useOrganizations } from "@/hooks/use-organization";

import type { Json, Tables } from "@/integrations/supabase/types";

/** Linha do rascunho como o editor precisa: com o `editor_state` inteiro. */
export interface MockupDraft {
  id: string;
  name: string;
  productName: string | null;
  productSku: string | null;
  thumbnailUrl: string | null;
  editorState: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  isTemplate: boolean;
}

/**
 * Rascunho na lista. `editorState` NAO existe aqui de proposito: a lista nao
 * baixa `editor_state` (trazia o logo em base64 inteiro). Quem abre o editor
 * busca o rascunho completo com `useMockupDraft(id)`.
 */
export type MockupDraftResumo = Omit<MockupDraft, "editorState">;

/** Flag persisted inside editor_state.meta — avoids a DDL migration on mockup_drafts. */
export function isDraftTemplate(editorState: Record<string, unknown> | null): boolean {
  const meta = editorState?.meta as Record<string, unknown> | undefined;
  return meta?.isTemplate === true;
}

/**
 * So a listagem do dashboard usa este hook, e ela precisa apenas de id, nome,
 * miniatura e datas. Baixar `editor_state` trazia o logo em base64 inteiro.
 */
const DRAFT_LIST_COLUMNS =
  "id, name, product_name, product_sku, thumbnail_url, created_at, updated_at, is_template";

type DraftListRow = Pick<
  Tables<"mockup_drafts">,
  | "id"
  | "name"
  | "product_name"
  | "product_sku"
  | "thumbnail_url"
  | "created_at"
  | "updated_at"
  | "is_template"
>;

/** Linha completa: a mesma da lista mais o `editor_state`. */
type DraftFullRow = DraftListRow & { editor_state?: Json | null };

function baseDoDraft(row: DraftListRow): MockupDraftResumo {
  return {
    id: row.id,
    name: row.name,
    productName: row.product_name,
    productSku: row.product_sku,
    thumbnailUrl: row.thumbnail_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    // A lista do dashboard nao baixa o editor_state; o selo de modelo vem de
    // public.mockup_drafts.is_template (espelhado pelo trigger), senao
    // Templates nasce sempre vazio.
    isTemplate: row.is_template === true,
  };
}

<<<<<<< HEAD
export type RascunhoParaGravar = {
  id?: string;
  name: string;
  productName?: string | null;
  productSku?: string | null;
  thumbnailUrl?: string | null;
  editorState?: Record<string, unknown> | null;
  isTemplate?: boolean;
};

/**
 * Grava o rascunho sem hook: quem chama monta o autosave com isso.
 *
 * Mora fora de `useMockupDrafts` de proposito. Antes era uma mutation dentro do
 * hook, e o objeto da mutation muda a cada renderizacao: cada gravacao devolvia
 * um `saveDraft` novo, o autosave do editor se reagendava e regravava a logo em
 * base64 mesmo parado.
 */
export async function gravarRascunho(
  draft: RascunhoParaGravar,
  contexto: { userId: string; organizationId: string | null },
): Promise<MockupDraft> {
  const { userId, organizationId: currentOrgId } = contexto;
  if (!userId) throw new Error("Not authenticated");

  const mergedState: Record<string, unknown> | null =
    draft.isTemplate !== undefined
      ? {
          ...(draft.editorState ?? {}),
          meta: {
            ...((draft.editorState?.meta as Record<string, unknown> | undefined) ?? {}),
            isTemplate: draft.isTemplate,
          },
        }
      : (draft.editorState ?? null);

  if (draft.id) {
    const { data, error } = await supabase
      .from("mockup_drafts")
      .update({
        name: draft.name,
        product_name: draft.productName ?? null,
        product_sku: draft.productSku ?? null,
        thumbnail_url: draft.thumbnailUrl ?? null,
        editor_state: mergedState as Json,
      })
      .eq("id", draft.id)
      .select()
      .single();
    if (error) throw error;
    return rowToDraft(data);
  }

  const { data, error } = await supabase
    .from("mockup_drafts")
    .insert({
      user_id: userId,
      organization_id: currentOrgId,
      name: draft.name,
      product_name: draft.productName ?? null,
      product_sku: draft.productSku ?? null,
      thumbnail_url: draft.thumbnailUrl ?? null,
      editor_state: mergedState as Json,
    })
    .select()
    .single();
  if (error) throw error;
  return rowToDraft(data);
=======
/** Linha da lista: sem `editorState`, para o compilador pegar quem abrir rascunho sem buscar. */
export function rowToDraft(row: DraftListRow): MockupDraftResumo {
  return baseDoDraft(row);
}

/** Linha vinda de `.select()` sem projecao: traz o `editor_state`. */
export function rowToDraftCompleto(row: DraftFullRow): MockupDraft {
  return {
    ...baseDoDraft(row),
    editorState: (row.editor_state as Record<string, unknown> | null) ?? null,
  };
}

/**
 * Rascunho completo para abrir no editor. Separado da lista porque
 * `editor_state` carrega o logo em base64: quem so lista nao pode pagar isso.
 */
export function useMockupDraft(id: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["mockup-draft", id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from("mockup_drafts")
        .select()
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data ? rowToDraftCompleto(data) : null;
    },
    enabled: !!user && !!id,
  });
}

/** Traz o rascunho inteiro (com `editor_state`) sob demanda. */
export async function fetchMockupDraft(id: string): Promise<MockupDraft | null> {
  const { data, error } = await supabase.from("mockup_drafts").select().eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? rowToDraftCompleto(data) : null;
>>>>>>> 42e2b3d2b (fix(mockup): rascunho salvo abre com a arte e nao grava por cima)
}

export function useMockupDrafts() {
  const { user } = useAuth();
  const { currentOrgId } = useOrganizations();
  const qc = useQueryClient();
  const key = ["mockup-drafts", user?.id, currentOrgId];

  const {
    data: drafts = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: key,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("mockup_drafts")
        .select(DRAFT_LIST_COLUMNS)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map(rowToDraft);
    },
    enabled: !!user,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["mockup-drafts"] });
    qc.invalidateQueries({ queryKey: ["mockup-draft"] });
  };

<<<<<<< HEAD
=======
  const saveMutation = useMutation({
    mutationFn: async (draft: {
      id?: string;
      name: string;
      productName?: string | null;
      productSku?: string | null;
      thumbnailUrl?: string | null;
      editorState?: Record<string, unknown> | null;
      isTemplate?: boolean;
    }) => {
      if (!user) throw new Error("Not authenticated");

      const mergedState: Record<string, unknown> | null =
        draft.isTemplate !== undefined
          ? {
              ...(draft.editorState ?? {}),
              meta: {
                ...((draft.editorState?.meta as Record<string, unknown> | undefined) ?? {}),
                isTemplate: draft.isTemplate,
              },
            }
          : (draft.editorState ?? null);

      if (draft.id) {
        const { data, error } = await supabase
          .from("mockup_drafts")
          .update({
            name: draft.name,
            product_name: draft.productName ?? null,
            product_sku: draft.productSku ?? null,
            thumbnail_url: draft.thumbnailUrl ?? null,
            editor_state: mergedState as Json,
          })
          .eq("id", draft.id)
          .select()
          .single();
        if (error) throw error;
        return rowToDraftCompleto(data);
      }

      const { data, error } = await supabase
        .from("mockup_drafts")
        .insert({
          user_id: user.id,
          organization_id: currentOrgId,
          name: draft.name,
          product_name: draft.productName ?? null,
          product_sku: draft.productSku ?? null,
          thumbnail_url: draft.thumbnailUrl ?? null,
          editor_state: mergedState as Json,
        })

        .select()
        .single();
      if (error) throw error;
      return rowToDraftCompleto(data);
    },
    onSuccess: invalidate,
  });

>>>>>>> 42e2b3d2b (fix(mockup): rascunho salvo abre com a arte e nao grava por cima)
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("mockup_drafts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const setTemplateMutation = useMutation({
    mutationFn: async ({ id, isTemplate }: { id: string; isTemplate: boolean }) => {
      if (!user) throw new Error("Not authenticated");
      // Le o estado atual no banco para preservar o editor_state (nao usar cache stale).
      const { data: current, error: fetchError } = await supabase
        .from("mockup_drafts")
        .select("editor_state")
        .eq("id", id)
        .single();
      if (fetchError) throw fetchError;
      const editorState = (current?.editor_state as Record<string, unknown> | null) ?? {};
      const { data, error } = await supabase
        .from("mockup_drafts")
        .update({
          editor_state: {
            ...editorState,
            meta: {
              ...((editorState.meta as Record<string, unknown>) ?? {}),
              isTemplate,
            },
          } as Json,
        })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return rowToDraftCompleto(data);
    },
    onSuccess: invalidate,
  });

  const deleteDraft = useCallback((id: string) => deleteMutation.mutateAsync(id), [deleteMutation]);

  const setTemplate = useCallback(
    (id: string, isTemplate: boolean) => setTemplateMutation.mutateAsync({ id, isTemplate }),
    [setTemplateMutation],
  );

  const getDraft = useCallback((id: string) => drafts.find((d) => d.id === id) ?? null, [drafts]);

  return {
    drafts,
    isLoading,
    isError,
    refetch,
    deleteDraft,
    setTemplate,
    getDraft,
    isSettingTemplate: setTemplateMutation.isPending,
    fetchDraft: fetchMockupDraft,
  };
}
