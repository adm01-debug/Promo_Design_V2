import { useQuery } from "@tanstack/react-query";
import { invokeMaintenance } from "@/features/organization/lib/invoke-maintenance";

export interface MaintenanceStats {
  audit_log_total: number;
  audit_log_older_180d: number;
  notifications_read_older_90d: number;
  status_audit_older_365d: number;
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
    refetchAll,
    isFetchingAny: statsQuery.isFetching || historyQuery.isFetching,
    isStatsLoading: statsQuery.isLoading,
    isStatsError: statsQuery.isError,
    isHistoryLoading: historyQuery.isLoading,
  };
}
