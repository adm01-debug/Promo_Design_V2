import { useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useOrganizations } from "@/hooks/use-organization";
import type { Tables } from "@/integrations/supabase/types";
import { toast } from "sonner";

// O historico crescia sem teto e a tela renderizava tudo de uma vez, travando
// o scroll e o navegador no celular. 60 itens cabem na rolagem sem travar.
const MAGICUP_HISTORY_LIMIT = 60;

export interface MagicUpHistoryItem {
  id: string;
  prompt: string;
  imageUrl: string;
  favorite: boolean;
  productName?: string;
  productSku?: string;
  style?: string;
  createdAt: string;
}

function rowToItem(row: Tables<"magicup_history">): MagicUpHistoryItem {
  return {
    id: row.id,
    prompt: row.prompt,
    imageUrl: row.image_url,
    favorite: row.favorite,
    productName: row.product_name ?? undefined,
    productSku: row.product_sku ?? undefined,
    style: row.style ?? undefined,
    createdAt: row.created_at,
  };
}

export function useMagicUpHistory() {
  const { user } = useAuth();
  const { currentOrgId } = useOrganizations();
  const queryClient = useQueryClient();

  const {
    data: items = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["magicup-history", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("magicup_history")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(MAGICUP_HISTORY_LIMIT);
      if (error) throw error;
      return (data ?? []).map(rowToItem);
    },
    enabled: !!user,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["magicup-history"] });

  const addMutation = useMutation({
    mutationFn: async (entry: Omit<MagicUpHistoryItem, "id" | "createdAt" | "favorite">) => {
      if (!user) throw new Error("Sessao ausente");
      // Sem organization_id o trigger de padroes nao dispara e favoritar nao
      // alimenta a IA: o insert e aceito e a gravacao fica sem efeito.
      if (!currentOrgId) throw new Error("Nenhuma organizacao ativa");
      const { error } = await supabase.from("magicup_history").insert({
        user_id: user.id,
        organization_id: currentOrgId,
        prompt: entry.prompt,
        image_url: entry.imageUrl,
        product_name: entry.productName || null,
        product_sku: entry.productSku || null,
        style: entry.style || null,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const toggleFavMutation = useMutation({
    // `variables` traz o valor que o usuario queria gravar, capturado no clique:
    // ler do cache aqui devolvia o valor ja invertido pelo onMutate e a estrela
    // voltava ao estado original depois do refetch.
    mutationFn: async ({ id, favorite }: { id: string; favorite: boolean }) => {
      const { error } = await supabase.from("magicup_history").update({ favorite }).eq("id", id);
      if (error) throw error;
    },
    onMutate: async ({ id }: { id: string; favorite: boolean }) => {
      const queryKey = ["magicup-history", user?.id] as const;
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<MagicUpHistoryItem[]>(queryKey);
      queryClient.setQueryData<MagicUpHistoryItem[]>(queryKey, (old) =>
        (old ?? []).map((i) => (i.id === id ? { ...i, favorite: !i.favorite } : i)),
      );
      return { previous, queryKey };
    },
    onError: (_err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.queryKey, context.previous);
      }
      toast.error("Não foi possível atualizar o favorito");
    },
    onSettled: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("magicup_history").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Imagem arquivada");
    },
    onError: () => toast.error("Não foi possível arquivar a imagem. Tente novamente."),
  });

  const addGeneration = useCallback(
    (entry: Omit<MagicUpHistoryItem, "id" | "createdAt" | "favorite">) => {
      addMutation.mutate(entry);
    },
    [addMutation],
  );

  const toggleFavorite = useCallback(
    (id: string) => {
      const item = queryClient
        .getQueryData<MagicUpHistoryItem[]>(["magicup-history", user?.id])
        ?.find((i) => i.id === id);
      if (!item) return;
      toggleFavMutation.mutate({ id, favorite: !item.favorite });
    },
    [toggleFavMutation, queryClient, user?.id],
  );

  const deleteItem = useCallback(
    async (id: string) => {
      await deleteMutation.mutateAsync(id);
    },
    [deleteMutation],
  );

  return { items, isLoading, isError, refetch, addGeneration, toggleFavorite, deleteItem };
}
