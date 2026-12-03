import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Loader2,
  Trash2,
  RefreshCcw,
  Database,
  Bell,
  History,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { invokeMaintenance } from "@/features/organization/lib/invoke-maintenance";
import { MaintenanceStorageSection } from "./MaintenanceStorageSection";
import { MaintenanceFailuresPanel } from "./MaintenanceFailuresPanel";
import { MaintenanceDurationPanel } from "./MaintenanceDurationPanel";
import { RetentionSettingsPanel } from "./RetentionSettingsPanel";
import { SloBaselinePanel } from "./SloBaselinePanel";
import { HealthDashboardPanel } from "./HealthDashboardPanel";
import { FailureHeatmapPanel } from "./FailureHeatmapPanel";
import { MonthlyGrowthPanel } from "./MonthlyGrowthPanel";
import { StorageProjectionPanel } from "./StorageProjectionPanel";
import { DbHealthPanel } from "./DbHealthPanel";
import { SlowQueriesPanel } from "./SlowQueriesPanel";
import { UnusedIndexesPanel } from "./UnusedIndexesPanel";
import { TableBloatPanel } from "./TableBloatPanel";
import { TopWritersPanel } from "./TopWritersPanel";
import { CacheHitPanel } from "./CacheHitPanel";
import { LiveActivityPanel } from "./LiveActivityPanel";
import { ReplicationStatusPanel } from "./ReplicationStatusPanel";
import { VacuumHealthPanel } from "./VacuumHealthPanel";
import { RecentIncidentsPanel } from "./RecentIncidentsPanel";
import { LongRunningTxnsPanel } from "./LongRunningTxnsPanel";
import { IndexBloatPanel } from "./IndexBloatPanel";
import { SequenceSaturationPanel } from "./SequenceSaturationPanel";

interface MaintenanceStats {
  audit_log_total: number;
  audit_log_older_180d: number;
  notifications_read_older_90d: number;
  status_audit_older_365d: number;
}

interface CleanupResult {
  audit_log_deleted: number;
  notifications_deleted: number;
  status_audit_deleted: number;
  duration_ms?: number;
  executed_at: string;
}

interface MaintenanceRun {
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

const STATUS_META: Record<
  MaintenanceRun["status"],
  { label: string; icon: typeof CheckCircle2; className: string }
> = {
  success: { label: "Sucesso", icon: CheckCircle2, className: "text-emerald-500" },
  error: { label: "Erro", icon: XCircle, className: "text-destructive" },
  partial: { label: "Parcial", icon: AlertTriangle, className: "text-amber-500" },
  skipped: { label: "Ignorada", icon: AlertTriangle, className: "text-muted-foreground" },
};

export function MaintenancePanel() {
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
        history_limit: 10,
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
    onError: (e: Error) => toast.error(`Falha na limpeza: ${e.message}`),
  });

  const stats = statsQuery.data?.stats;
  const history = historyQuery.data?.history ?? [];

  const rows = [
    {
      icon: Database,
      label: "Logs de auditoria (>180 dias)",
      value: stats?.audit_log_older_180d ?? 0,
      total: stats?.audit_log_total ?? 0,
    },
    {
      icon: Bell,
      label: "Notificações lidas (>90 dias)",
      value: stats?.notifications_read_older_90d ?? 0,
    },
    {
      icon: History,
      label: "Histórico de status (>365 dias)",
      value: stats?.status_audit_older_365d ?? 0,
    },
  ];

  const totalPending =
    (stats?.audit_log_older_180d ?? 0) +
    (stats?.notifications_read_older_90d ?? 0) +
    (stats?.status_audit_older_365d ?? 0);

  const refetchAll = () => {
    statsQuery.refetch();
    historyQuery.refetch();
  };

  const isFetchingAny = statsQuery.isFetching || historyQuery.isFetching;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Database className="h-4 w-4" /> Manutenção do banco de dados
        </CardTitle>
        <Button
          variant="ghost"
          size="icon"
          onClick={refetchAll}
          disabled={isFetchingAny}
          title="Atualizar tudo"
          aria-label="Atualizar todos os painéis de manutenção"
        >
          <RefreshCcw className={`h-4 w-4 ${isFetchingAny ? "animate-spin" : ""}`} />
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Painel consolidado de saúde */}
        <HealthDashboardPanel />

        {/* Incidentes recentes (60 min) */}
        <RecentIncidentsPanel />

        <p className="text-xs text-muted-foreground">
          A limpeza automática roda todo domingo às 03:00 UTC. Apenas registros fora do período de
          retenção são removidos.
        </p>

        {/* Métricas de retenção */}
        {statsQuery.isLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm py-6">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando estatísticas…
          </div>
        ) : statsQuery.isError ? (
          <p className="text-sm text-destructive">
            Não foi possível carregar estatísticas. Verifique se você é owner/admin.
          </p>
        ) : (
          <div className="space-y-2">
            {rows.map(({ icon: Icon, label, value, total }) => (
              <div key={label} className="flex items-center justify-between p-3 rounded-md border">
                <div className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={value > 0 ? "default" : "secondary"} className="font-mono">
                    {value.toLocaleString("pt-BR")}
                  </Badge>
                  {typeof total === "number" && (
                    <span className="text-[10px] text-muted-foreground font-mono">
                      / {total.toLocaleString("pt-BR")}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t">
          <div className="text-xs text-muted-foreground">
            {totalPending > 0
              ? `${totalPending.toLocaleString("pt-BR")} registros elegíveis para remoção`
              : "Nenhum registro elegível no momento"}
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="destructive"
                size="sm"
                disabled={cleanupMutation.isPending || totalPending === 0}
                className="gap-1.5"
              >
                {cleanupMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Executar limpeza agora
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirmar limpeza manual</AlertDialogTitle>
                <AlertDialogDescription>
                  Isso removerá permanentemente registros fora do período de retenção (auditoria
                  &gt; 180 dias, notificações lidas &gt; 90 dias, histórico &gt; 365 dias). Esta
                  ação não pode ser desfeita.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => cleanupMutation.mutate()}>
                  Executar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        <MaintenanceStorageSection />

        {/* Histórico de execuções */}
        <div className="space-y-3 pt-4 border-t">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" /> Últimas execuções
          </h3>
          {historyQuery.isLoading ? (
            <div className="flex items-center gap-2 text-muted-foreground text-sm py-4">
              <Loader2 className="h-4 w-4 animate-spin" /> Carregando histórico…
            </div>
          ) : history.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nenhuma execução registrada ainda.</p>
          ) : (
            <div className="space-y-1.5">
              {history.map((run) => {
                const meta = STATUS_META[run.status];
                const Icon = meta.icon;
                const total =
                  run.audit_deleted + run.notifications_deleted + run.status_audit_deleted;
                return (
                  <div
                    key={run.id}
                    className="flex items-center justify-between p-2.5 rounded-md border text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${meta.className}`} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className="text-[9px] uppercase font-mono h-4 px-1"
                          >
                            {run.source}
                          </Badge>
                          <span className="text-muted-foreground">
                            {format(new Date(run.created_at), "dd/MM/yy HH:mm:ss", {
                              locale: ptBR,
                            })}
                          </span>
                        </div>
                        {run.error_message && (
                          <p
                            className="text-[10px] text-destructive truncate mt-0.5"
                            title={run.error_message}
                          >
                            {run.error_message}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono text-[10px]">
                      <span className="text-muted-foreground">
                        {total.toLocaleString("pt-BR")} rem.
                      </span>
                      {run.duration_ms != null && (
                        <span className="text-muted-foreground">{run.duration_ms}ms</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Retenção configurável por organização */}
        <RetentionSettingsPanel />

        {/* Latência (percentis) */}
        <MaintenanceDurationPanel />

        {/* SLO — regressão de p95 */}
        <SloBaselinePanel />

        {/* Falhas & diagnóstico */}
        {/* Heatmap de falhas por dia/hora */}
        {/* Ranking de crescimento mensal */}
        <MonthlyGrowthPanel />

        {/* Projeção linear de armazenamento */}
        <StorageProjectionPanel />

        {/* Saúde do Postgres (métricas do servidor) */}
        <DbHealthPanel />

        {/* Queries mais lentas (pg_stat_statements) */}
        <SlowQueriesPanel />

        {/* Índices ociosos (candidatos a remoção) */}
        <UnusedIndexesPanel />

        {/* Saúde de vacuum & tuplas mortas */}
        <TableBloatPanel />

        {/* Top escritores para tuning de autovacuum */}
        <TopWritersPanel />

        {/* Cache hit ratio e uso de índices por tabela */}
        <CacheHitPanel />

        {/* Atividade em tempo real: queries, locks e conexões */}
        <LiveActivityPanel />

        {/* Transações longas com opção de encerrar backend */}
        <LongRunningTxnsPanel />
        <IndexBloatPanel />
        <SequenceSaturationPanel />

        {/* Status de replicação e WAL */}
        <ReplicationStatusPanel />

        {/* Saúde de vacuum/analyze por tabela */}
        <VacuumHealthPanel />

        {/* Heatmap de falhas por dia/hora */}
        <FailureHeatmapPanel />

        {/* Falhas & diagnóstico */}
        <MaintenanceFailuresPanel />
      </CardContent>
    </Card>
  );
}
