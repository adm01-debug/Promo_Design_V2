import { useMemo } from "react";
import { ErroAviso } from "@/lib/mensagem-erro";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { edgeErrorMessage } from "@/lib/functions-client";
import { useOrganizations } from "@/hooks/use-organization";
import type { Tables } from "@/integrations/supabase/types";
import { toast } from "sonner";
import { useMagicUpStyles } from "./use-magic-up-styles";

export type MagicUpJob = Tables<"magic_up_jobs">;

const MAGIC_UP_STYLE_LABELS: Record<string, string> = {
  premium: "Premium",
  lifestyle: "Lifestyle",
  flatlay: "Flat Lay",
  minimal: "Minimalista",
  corporate: "Corporativo",
  ecommerce: "E-commerce",
  social: "Social Media",
  outdoor: "Outdoor",
};

export function useMagicUpJobs() {
  const { currentOrgId } = useOrganizations();
  const queryClient = useQueryClient();
  const { styles: customStyles } = useMagicUpStyles();
  const styleLabels: Record<string, string> = useMemo(() => {
    const merged = { ...MAGIC_UP_STYLE_LABELS };
    for (const s of customStyles) merged[s.slug] = s.name;
    return merged;
  }, [customStyles]);
  const queryKey = ["magic-up-jobs", currentOrgId];

  const {
    data: jobs = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey,
    enabled: !!currentOrgId,
    // Polling: a fila é processada na edge function fora do navegador.
    refetchInterval: (query) => (query.state.status === "error" ? false : 3000),
    queryFn: async () => {
      if (!currentOrgId) return [];
      const { data, error } = await supabase.functions.invoke<{ jobs: MagicUpJob[] }>(
        "magic-up-jobs",
        { body: { action: "list", organizationId: currentOrgId } },
      );
      if (error)
        throw new ErroAviso(await edgeErrorMessage(error, "Falha ao carregar a fila de jobs."));
      return data?.jobs ?? [];
    },
  });

  const enqueueBatch = useMutation({
    mutationFn: async (input: {
      prompt: string;
      /** Prompt especifico de um estilo; vence `prompt` para os estilos listados. */
      stylePrompts?: Record<string, string>;
      productName?: string;
      productSku?: string;
      styles: string[];
    }) => {
      if (!currentOrgId) throw new Error("Nenhuma organização selecionada");
      const { data, error } = await supabase.functions.invoke<{ jobs: MagicUpJob[] }>(
        "magic-up-jobs",
        {
          body: {
            action: "enqueue",
            organizationId: currentOrgId,
            prompt: input.prompt,
            stylePrompts: input.stylePrompts,
            productName: input.productName ?? null,
            productSku: input.productSku ?? null,
            styles: input.styles,
          },
        },
      );
      if (error) throw new ErroAviso(await edgeErrorMessage(error, "Falha ao enfileirar o lote."));
      return data?.jobs ?? [];
    },
    onSuccess: (created) => {
      queryClient.setQueryData<MagicUpJob[]>(queryKey, (old = []) => [...created, ...old]);
      toast.success(
        `${created.length === 1 ? "1 imagem na fila" : `${created.length} imagens na fila`}`,
      );
    },
    onError: (err) => {
      const message = err instanceof Error ? err.message : "Falha ao enfileirar o lote";
      toast.error(message);
    },
  });

  const cancelJob = useMutation({
    mutationFn: async (jobId: string) => {
      const { data, error } = await supabase.functions.invoke("magic-up-jobs", {
        body: { action: "cancel", jobId },
      });
      if (error) throw new ErroAviso(await edgeErrorMessage(error, "Falha ao cancelar o job."));
      return data;
    },
    onSuccess: () => {
      toast.success("Geração cancelada");
      return queryClient.invalidateQueries({ queryKey });
    },
    onError: (err) => {
      const message = err instanceof Error ? err.message : "Falha ao cancelar o job";
      toast.error(message);
    },
  });

  return {
    jobs,
    isLoading,
    isError,
    error,
    refetch,
    styleLabels,
    enqueueBatch,
    cancelJob,
  };
}
