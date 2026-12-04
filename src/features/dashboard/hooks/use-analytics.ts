import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  aggregateAiUsage,
  type AiUsageRow,
  type AnalyticsData,
} from "@/features/dashboard/lib/ai-usage-aggregate";

export type { AnalyticsData } from "@/features/dashboard/lib/ai-usage-aggregate";

export interface AnalyticsCard {
  label: string;
  value: number;
  suffix: string;
  hint: string;
}

const AI_USAGE_PAGE_SIZE = 1000;

/**
 * Metricas avancadas de uso de IA da organizacao no mes corrente.
 * Reutiliza `ai_usage_log` (RLS ja restringe a admins/owners da organizacao).
 */
export function useAnalytics(organizationId: string | null | undefined) {
  return useQuery<AnalyticsData>({
    queryKey: ["analytics", organizationId],
    enabled: !!organizationId,
    staleTime: 60_000,
    queryFn: async () => {
      if (!organizationId) throw new Error("missing_scope");
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      // PostgREST corta em 1000 linhas por request: sem paginar, o mes
      // inteiro de uma organizacao ativa chegava truncado e os totais
      // saiam subestimados.
      const rows: AiUsageRow[] = [];
      for (let from = 0; ; from += AI_USAGE_PAGE_SIZE) {
        const { data, error } = await supabase
          .from("ai_usage_log")
          .select("feature_name, model_name, tokens_in, tokens_out, cost_estimate, created_at")
          .eq("organization_id", organizationId)
          .gte("created_at", monthStart.toISOString())
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .range(from, from + AI_USAGE_PAGE_SIZE - 1);

        if (error) throw error;
        const page = data ?? [];
        rows.push(...page);
        if (page.length < AI_USAGE_PAGE_SIZE) break;
      }

      return aggregateAiUsage(rows);
    },
  });
}
