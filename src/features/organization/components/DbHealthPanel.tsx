import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/StatCard";
import { HeartPulse, RefreshCcw, AlertTriangle } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { Spinner } from "@/components/ui/spinner";

interface DbHealth {
  db_size_bytes: number;
  connections: {
    total: number;
    active: number;
    idle: number;
    idle_in_transaction?: number;
    max?: number;
    saturation_pct?: number;
  };
  longest_txn_ms?: number;
  cache_hit_ratio: number;
  deadlocks: number;
  xact_rollback: number;
  xact_commit: number;
  temp_bytes: number;
  captured_at: string;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = s / 60;
  if (m < 60) return `${m.toFixed(1)}min`;
  return `${(m / 60).toFixed(1)}h`;
}

async function fetchDbHealth(): Promise<DbHealth> {
  const { data, error } = await supabase.functions.invoke("admin-maintenance", {
    body: { action: "db_health" },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data.health as DbHealth;
}

export function DbHealthPanel() {
  const query = useQuery({
    queryKey: ["db-health"],
    staleTime: 30_000,
    refetchInterval: 60_000,
    queryFn: fetchDbHealth,
  });

  const h = query.data;
  const cacheStatus = h
    ? h.cache_hit_ratio >= 99
      ? { color: "text-success", label: "excelente" }
      : h.cache_hit_ratio >= 95
        ? { color: "text-info", label: "bom" }
        : h.cache_hit_ratio >= 90
          ? { color: "text-warning", label: "atenção" }
          : { color: "text-destructive", label: "crítico" }
    : null;

  const totalXact = h ? h.xact_commit + h.xact_rollback : 0;
  const rollbackPct = h && totalXact > 0 ? (h.xact_rollback / totalXact) * 100 : 0;

  const saturation = h?.connections.saturation_pct ?? 0;
  const saturationColor =
    saturation >= 80 ? "text-destructive" : saturation >= 60 ? "text-warning" : "text-success";

  const longestTxnMs = h?.longest_txn_ms ?? 0;
  const longestTxnColor =
    longestTxnMs >= 60_000 ? "text-destructive" : longestTxnMs >= 5_000 ? "text-warning" : "";

  const idleInTxn = h?.connections.idle_in_transaction ?? 0;
  const showAlert = saturation >= 80 || idleInTxn >= 5 || longestTxnMs >= 60_000;

  return (
    <div className="space-y-3 pt-4 border-t">
      <div className="flex items-center justify-between">
        <h3 className="text-section font-semibold flex items-center gap-2">
          <HeartPulse className="h-4 w-4 text-muted-foreground" /> Saúde do banco de dados
        </h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => query.refetch()}
          disabled={query.isFetching}
          className="h-8 w-8"
          title="Atualizar"
          aria-label="Atualizar saúde do banco de dados"
        >
          <RefreshCcw className={`h-4.5 w-4.5 ${query.isFetching ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {query.isLoading ? (
        <div className="flex items-center gap-2 text-muted-foreground text-sm py-4">
          <Spinner size="sm" /> Consultando servidor…
        </div>
      ) : query.isError || !h ? (
        <p className="text-sm text-destructive">Falha ao consultar a saúde do banco de dados.</p>
      ) : (
        <>
          {showAlert && (
            <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/5 p-2 text-xs">
              <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                {saturation >= 80 && (
                  <p>
                    Pool saturado: <strong>{saturation.toFixed(0)}%</strong> das conexões em uso.
                  </p>
                )}
                {idleInTxn >= 5 && (
                  <p>
                    <strong>{idleInTxn}</strong> conexões idle-in-transaction — possível vazamento
                    de transações no app.
                  </p>
                )}
                {longestTxnMs >= 60_000 && (
                  <p>
                    Transação aberta há <strong>{formatDuration(longestTxnMs)}</strong> — pode
                    bloquear autovacuum.
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <StatCard inline label="Tamanho do banco" value={formatBytes(h.db_size_bytes)} />

            <StatCard
              inline
              label="Conexões"
              value={
                <>
                  {h.connections.total}
                  {h.connections.max ? (
                    <span className="text-xs text-muted-foreground"> / {h.connections.max}</span>
                  ) : null}
                  {typeof h.connections.saturation_pct === "number" && (
                    <span className={`ml-1 text-caption ${saturationColor}`}>
                      {saturation.toFixed(0)}%
                    </span>
                  )}
                </>
              }
              hint={`${h.connections.active} ativas · ${h.connections.idle} idle${
                idleInTxn > 0 ? ` · ${idleInTxn} idle-txn` : ""
              }`}
            />

            <StatCard
              inline
              label="Cache hit"
              value={`${h.cache_hit_ratio.toFixed(2)}%`}
              hint={cacheStatus?.label}
            />

            <div className="p-2 rounded-md border">
              <div className="text-caption uppercase text-muted-foreground font-mono">
                Deadlocks
              </div>
              <div
                className={`text-sm font-mono font-semibold mt-0.5 ${h.deadlocks > 0 ? "text-warning" : ""}`}
              >
                {h.deadlocks > 0 && (
                  <AlertTriangle className="mr-1 inline h-3.5 w-3.5" aria-hidden />
                )}
                <span className="sr-only">{h.deadlocks > 0 ? "Fora do limite: " : ""}</span>
                {h.deadlocks.toLocaleString("pt-BR")}
              </div>
              <div className="text-caption text-muted-foreground mt-0.5">acumulado desde boot</div>
            </div>

            <div className="p-2 rounded-md border">
              <div className="text-caption uppercase text-muted-foreground font-mono">
                Rollbacks
              </div>
              <div
                className={`text-sm font-mono font-semibold mt-0.5 ${rollbackPct > 5 ? "text-warning" : ""}`}
              >
                {rollbackPct > 5 && (
                  <AlertTriangle className="mr-1 inline h-3.5 w-3.5" aria-hidden />
                )}
                <span className="sr-only">{rollbackPct > 5 ? "Fora do limite: " : ""}</span>
                {h.xact_rollback.toLocaleString("pt-BR")}
              </div>
              <div className="text-caption text-muted-foreground mt-0.5">
                {rollbackPct.toFixed(2)}% do total
              </div>
            </div>

            <div className="p-2 rounded-md border">
              <div className="text-caption uppercase text-muted-foreground font-mono">Commits</div>
              <div className="text-sm font-mono font-semibold mt-0.5">
                {h.xact_commit.toLocaleString("pt-BR")}
              </div>
            </div>

            <div className="p-2 rounded-md border">
              <div className="text-caption uppercase text-muted-foreground font-mono">
                Txn mais longa
              </div>
              <div className={`text-sm font-mono font-semibold mt-0.5 ${longestTxnColor}`}>
                {longestTxnMs > 0 ? formatDuration(longestTxnMs) : "—"}
              </div>
              <div className="text-caption text-muted-foreground mt-0.5">
                idade da transação aberta
              </div>
            </div>

            <div className="p-2 rounded-md border">
              <div className="text-caption uppercase text-muted-foreground font-mono">
                Temp files
              </div>
              <div className="text-sm font-semibold mt-0.5">{formatBytes(h.temp_bytes)}</div>
              <div className="text-caption leading-[18px] text-muted-foreground mt-0.5">
                Uso de disco temporário (queries que estouraram work_mem)
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
