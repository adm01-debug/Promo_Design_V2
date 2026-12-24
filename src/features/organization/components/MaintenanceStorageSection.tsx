import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  HardDrive,
  Loader2,
  Minus,
  TrendingDown,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import { formatDistanceToNow, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";
import { invokeMaintenance } from "@/features/organization/lib/invoke-maintenance";
import { formatBytes } from "@/features/organization/lib/format-bytes";
import type { GrowthRow, TableSize } from "@/features/organization/lib/maintenance-types";
import MiniSparkline from "@/components/MiniSparkline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SnapshotHistoryDialog } from "./SnapshotHistoryDialog";

interface SizeHistoryRow {
  table_name: string;
  total_bytes: number;
  captured_at: string;
}

function useSizeHistory() {
  return useQuery({
    queryKey: ["maintenance-size-history", 90],
    staleTime: 5 * 60_000,
    queryFn: () =>
      invokeMaintenance<{ ok: true; history: SizeHistoryRow[]; days: number }>({
        action: "size_history",
        size_history_days: 90,
      }),
  });
}

/**
 * Crescimento semanal + uso em disco por tabela. Separado do MaintenancePanel
 * para isolar as duas queries de tamanho e a ação de snapshot.
 */
export function MaintenanceStorageSection() {
  const qc = useQueryClient();
  const sizeHistoryQuery = useSizeHistory();
  // Ancora o "agora" na montagem: `Date.now()` no render faria o alerta de
  // staleness piscar a cada re-render mesmo com o snapshot inalterado.
  const [nowMs] = useState(() => Date.now());

  const sizesQuery = useQuery({
    queryKey: ["maintenance-table-sizes"],
    staleTime: 5 * 60_000,
    queryFn: () => invokeMaintenance<{ ok: true; tables: TableSize[] }>({ action: "table_sizes" }),
  });

  const growthQuery = useQuery({
    queryKey: ["maintenance-growth", 7],
    staleTime: 5 * 60_000,
    queryFn: () =>
      invokeMaintenance<{ ok: true; growth: GrowthRow[]; days_back: number }>({
        action: "growth",
        growth_days_back: 7,
      }),
  });

  const snapshotMutation = useMutation({
    mutationFn: () =>
      invokeMaintenance<{ ok: true; result: { inserted?: number; skipped?: boolean } }>({
        action: "capture_snapshot",
      }),
    onSuccess: (data) => {
      if (data.result?.skipped) {
        toast.info("Snapshot em andamento por outro processo");
      } else {
        toast.success(`Snapshot capturado (${data.result?.inserted ?? 0} tabelas)`);
      }
      qc.invalidateQueries({ queryKey: ["maintenance-growth", 7] });
      qc.invalidateQueries({ queryKey: ["maintenance-table-sizes"] });
      qc.invalidateQueries({ queryKey: ["maintenance-size-history", 90] });
    },
    onError: (e: Error) => toast.error(`Falha no snapshot: ${e.message}`),
  });

  const tables = sizesQuery.data?.tables ?? [];
  const growth = growthQuery.data?.growth ?? [];
  const maxBytes = tables.reduce((m, t) => Math.max(m, t.total_bytes), 0);

  // Agrupa o histórico de tamanho por tabela numa série ordenada de total_bytes.
  const sizeSeriesByTable = (() => {
    const map = new Map<string, number[]>();
    for (const row of sizeHistoryQuery.data?.history ?? []) {
      const arr = map.get(row.table_name) ?? [];
      arr.push(row.total_bytes);
      map.set(row.table_name, arr);
    }
    return map;
  })();

  const staleSnapshotSince = (() => {
    const hist = sizeHistoryQuery.data?.history ?? [];
    if (hist.length === 0) return null;
    const latest = hist.reduce(
      (m, r) => (r.captured_at > m ? r.captured_at : m),
      hist[0].captured_at,
    );
    return nowMs - new Date(latest).getTime() >= 24 * 60 * 60 * 1000 ? latest : null;
  })();

  return (
    <>
      {staleSnapshotSince && (
        <Alert variant="destructive" className="border-amber-500/40 bg-amber-500/5 text-foreground">
          <AlertCircle className="h-4 w-4 text-amber-500" />
          <AlertTitle className="text-sm">Snapshot desatualizado</AlertTitle>
          <AlertDescription className="text-xs">
            Último snapshot capturado há{" "}
            {formatDistanceToNow(parseISO(staleSnapshotSince), { locale: ptBR })}. O cron pode estar
            falhando — verifique o painel de diagnóstico ou execute uma captura manual.
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-3 pt-4 border-t">
        <div className="flex items-center justify-between">
          <h3 className="text-section font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-muted-foreground" /> Crescimento (últimos 7 dias)
          </h3>
          <div className="flex items-center gap-2">
            <SnapshotHistoryDialog />
            <Button
              variant="outline"
              size="sm"
              onClick={() => snapshotMutation.mutate()}
              disabled={snapshotMutation.isPending}
              className="gap-1.5 h-7 text-xs"
              title="Captura um snapshot manual do tamanho atual"
            >
              {snapshotMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4 shrink-0" />
              )}
              Capturar snapshot
            </Button>
          </div>
        </div>
        {growthQuery.isLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm py-4">
            <Loader2 className="h-4 w-4 animate-spin" /> Calculando delta…
          </div>
        ) : growth.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Nenhum snapshot histórico. Clique em "Capturar snapshot" para iniciar a coleta de
            métricas.
          </p>
        ) : (
          <div className="space-y-1.5">
            {growth.map((g) => {
              const hasBaseline = g.delta_bytes !== null && g.previous_bytes !== null;
              const positive = (g.delta_bytes ?? 0) > 0;
              const negative = (g.delta_bytes ?? 0) < 0;
              const Icon = !hasBaseline
                ? Minus
                : positive
                  ? TrendingUp
                  : negative
                    ? TrendingDown
                    : Minus;
              const color = !hasBaseline
                ? "text-muted-foreground"
                : positive
                  ? "text-amber-500"
                  : negative
                    ? "text-emerald-500"
                    : "text-muted-foreground";
              return (
                <div
                  key={g.table}
                  className="flex items-center justify-between p-2 rounded-md border text-xs"
                >
                  <span className="font-mono text-muted-foreground truncate">{g.table}</span>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-muted-foreground">{formatBytes(g.current_bytes)}</span>
                    <Icon className={`h-4 w-4 ${color}`} />
                    <span className={`${color} min-w-[70px] text-right`}>
                      {!hasBaseline
                        ? "—"
                        : `${positive ? "+" : ""}${formatBytes(Math.abs(g.delta_bytes ?? 0))}${g.delta_pct !== null ? ` (${g.delta_pct > 0 ? "+" : ""}${g.delta_pct}%)` : ""}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-3 pt-4 border-t">
        <div className="flex items-center justify-between">
          <h3 className="text-section font-semibold flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-muted-foreground" /> Uso em disco por tabela
          </h3>
          <span className="text-caption text-muted-foreground">Sparkline: evolução em 90 dias</span>
        </div>
        {sizesQuery.isLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm py-4">
            <Loader2 className="h-4 w-4 animate-spin" /> Medindo tabelas…
          </div>
        ) : tables.length === 0 ? (
          <p className="text-xs text-muted-foreground">Sem dados disponíveis.</p>
        ) : (
          <div className="space-y-1.5">
            {tables.map((t) => {
              const pct = maxBytes > 0 ? (t.total_bytes / maxBytes) * 100 : 0;
              const series = sizeSeriesByTable.get(t.table) ?? [];
              return (
                <div key={t.table} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-mono text-muted-foreground truncate">{t.table}</span>
                    <span className="flex items-center gap-2 shrink-0">
                      {series.length >= 2 ? (
                        <MiniSparkline data={series} width={72} height={18} />
                      ) : (
                        <span
                          className="text-caption text-muted-foreground"
                          title="Aguardando snapshots (mínimo 2 pontos)"
                        >
                          —
                        </span>
                      )}
                      <span className="text-caption text-muted-foreground">
                        ~{t.row_estimate.toLocaleString("pt-BR")} linhas
                      </span>
                      <Badge variant="outline" className="font-mono text-caption">
                        {formatBytes(t.total_bytes)}
                      </Badge>
                    </span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary/70 transition-[color,background-color,border-color,box-shadow,transform,opacity]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
