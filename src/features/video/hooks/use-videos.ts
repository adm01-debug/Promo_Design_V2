import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useOrganizations } from "@/hooks/use-organization";
import { toast } from "sonner";
import { mensagemErro } from "@/lib/mensagem-erro";

export interface VideoEntry {
  id: string;
  organization_id: string;
  client_id?: string;
  created_by: string;
  name: string;
  product_name?: string;
  product_sku?: string;
  video_url: string;
  thumbnail_url?: string;
  aspect_ratio: string;
  duration: number;
  style?: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export function useVideos(options: { search?: string } = {}) {
  const { currentOrgId } = useOrganizations();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["videos", currentOrgId, options.search],
    queryFn: async () => {
      if (!currentOrgId) return [];

      let q = supabase
        .from("videos")
        .select("*")
        .eq("organization_id", currentOrgId)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (options.search) {
        // Virgula e parenteses fecham o `or()` do PostgREST e derrubam a lista.
        const term = options.search.replace(/[%(),]/g, "").trim();
        if (term) {
          q = q.or(
            `name.ilike.%${term}%,product_name.ilike.%${term}%,product_sku.ilike.%${term}%`,
          );
        }
      }

      const { data, error } = await q;
      if (error) throw error;
      return data as VideoEntry[];
    },
    enabled: !!currentOrgId,
  });

  // Regra do dono (PM-E144): nada é apagado pelo botão. Vídeo sai do histórico
  // por arquivamento, e o registro continua no banco.
  const archiveVideo = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("videos")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["videos"] });
      toast.success("Vídeo arquivado");
    },
    onError: (err) => {
      toast.error(mensagemErro(err, "arquivar o vídeo"));
    },
  });

  return {
    videos: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    archiveVideo,
  };
}
