import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { invokeMaintenance } from "@/features/organization/lib/invoke-maintenance";
import { mensagemErro } from "@/lib/mensagem-erro";

export interface MaintenanceStats {
  audit_log_total: number;
  audit_log_older_180d: number;
  notifications_read_older_90d: number;
  status_audit_older_365d: number;
}

export interface CleanupResult {
  audit_log_deleted: number;
  notifications_deleted: number;
  status_audit_deleted: number;
  duration_ms?: number;
  executed_at: string;
}

export interface MaintenanceRun {
  id: string;
  triggered_by: string | null;
  source: "cron" | "manual";
  status: "success" | "error" | "partial" | "skipped";
  audit_deleted: number;
  notifications_deleted: number;
  status_audit_deleted: number;
  duration_ms: number | null;
  error_message: string | null;
  started_at: string;
  finished_at: string | null;
  created_at: string;
}

const HISTORY_LIMIT = 10;

export interface PendingStats {
  audit_log_older_180d?: number;
  notifications_read_older_90d?: number;
  status_audit_older_365d?: number;
}

export function sumPending(stats: PendingStats | undefined): number {
  return (
    (stats?.audit_log_older_180d ?? 0) +
    (stats?.notifications_read_older_90d ?? 0) +
    (stats?.status_audit_older_365d ?? 0)
  );
}

export function useMaintenanceData() {
  const qc = useQueryClient();

  const statsQuery = useQuery({
    queryKey: ["maintenance-stats"],
    staleTime: 60_000,
    queryFn: () => invokeMaintenance<{ ok: true; stats: MaintenanceStats }>({ action: "stats" }),
  });

  const historyQuery = useQuery({
    queryKey: ["maintenance-history"],
    staleTime: 60_000,
    queryFn: () =>
      invokeMaintenance<{ ok: true; history: MaintenanceRun[] }>({
        action: "history",
        history_limit: HISTORY_LIMIT,
      }),
  });

  const cleanupMutation = useMutation({
    mutationFn: () => invokeMaintenance<{ ok: true; result: CleanupResult }>({ action: "cleanup" }),
    onSuccess: (data) => {
      const r = data.result;
      const total =
        (r.audit_log_deleted ?? 0) + (r.notifications_deleted ?? 0) + (r.status_audit_deleted ?? 0);
      toast.success(
        total > 0
          ? `Limpeza concluída: ${total} registros removidos${r.duration_ms ? ` em ${r.duration_ms}ms` : ""}`
          : "Limpeza executada — nenhum registro elegível",
      );
      qc.invalidateQueries({ queryKey: ["maintenance-stats"] });
      qc.invalidateQueries({ queryKey: ["maintenance-history"] });
      qc.invalidateQueries({ queryKey: ["maintenance-table-sizes"] });
    },
    onError: (e: Error) => toast.error(mensagemErro(err, "limpar os dados antigos")),
  });

  const stats = statsQuery.data?.stats;
  const history = historyQuery.data?.history ?? [];
  const totalPending = sumPending(stats);

  const refetchAll = () => {
    statsQuery.refetch();
    historyQuery.refetch();
  };

  return {
    stats,
    history,
    totalPending,
    cleanupMutation,
    refetchAll,
    isFetchingAny: statsQuery.isFetching || historyQuery.isFetching,
    isStatsLoading: statsQuery.isLoading,
    isStatsError: statsQuery.isError,
    isHistoryLoading: historyQuery.isLoading,
  };
}
