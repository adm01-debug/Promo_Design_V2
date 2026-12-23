import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HeartPulse, Loader2, RefreshCcw, AlertTriangle } from "lucide-react";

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

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(Math.abs(bytes)) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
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
      ? { color: "text-emerald-500", label: "excelente" }
      : h.cache_hit_ratio >= 95
        ? { color: "text-sky-500", label: "bom" }
        : h.cache_hit_ratio >= 90
          ? { color: "text-amber-500", label: "atenção" }
          : { color: "text-destructive", label: "crítico" }
    : null;

  const totalXact = h ? h.xact_commit + h.xact_rollback : 0;
  const rollbackPct = h && totalXact > 0 ? (h.xact_rollback / totalXact) * 100 : 0;

  const saturation = h?.connections.saturation_pct ?? 0;
  const saturationColor =
    saturation >= 80
      ? "text-destructive"
      : saturation >= 60
        ? "text-amber-500"
        : "text-emerald-500";

  const longestTxnMs = h?.longest_txn_ms ?? 0;
  const longestTxnColor =
    longestTxnMs >= 60_000 ? "text-destructive" : longestTxnMs >= 5_000 ? "text-amber-500" : "";

  const idleInTxn = h?.connections.idle_in_transaction ?? 0;
  const showAlert = saturation >= 80 || idleInTxn >= 5 || longestTxnMs >= 60_000;

  return (
    <div className="space-y-3 pt-4 border-t">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <HeartPulse className="h-4 w-4 text-muted-foreground" /> Saúde do Postgres
        </h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => query.refetch()}
          disabled={query.isFetching}
          className="h-7 w-7"
          title="Atualizar"
          aria-label="Atualizar saúde do Postgres"
        >
          <RefreshCcw className={`h-3.5 w-3.5 ${query.isFetching ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {query.isLoading ? (
        <div className="flex items-center gap-2 text-muted-foreground text-sm py-4">
          <Loader2 className="h-4 w-4 animate-spin" /> Consultando servidor…
        </div>
      ) : query.isError || !h ? (
        <p className="text-sm text-destructive">Falha ao consultar saúde do Postgres.</p>
      ) : (
        <>
          {showAlert && (
            <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/5 p-2.5 text-xs">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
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
            <div className="p-2.5 rounded-md border">
              <div className="text-[9px] uppercase text-muted-foreground font-mono">Tamanho DB</div>
              <div className="text-sm font-mono font-semibold mt-0.5">
                {formatBytes(h.db_size_bytes)}
              </div>
            </div>

            <div className="p-2.5 rounded-md border">
              <div className="text-[9px] uppercase text-muted-foreground font-mono flex items-center justify-between">
                <span>Conexões</span>
                {typeof h.connections.saturation_pct === "number" && (
                  <Badge variant="outline" className={`${saturationColor} text-[8px] h-3.5 px-1`}>
                    {saturation.toFixed(0)}%
                  </Badge>
                )}
              </div>
              <div className="text-sm font-mono font-semibold mt-0.5">
                {h.connections.total}
                {h.connections.max ? (
                  <span className="text-muted-foreground text-xs"> / {h.connections.max}</span>
                ) : null}
              </div>
              <div className="text-caption text-muted-foreground mt-0.5">
                {h.connections.active} ativas · {h.connections.idle} idle
                {idleInTxn > 0 ? ` · ${idleInTxn} idle-txn` : ""}
              </div>
            </div>

            <div className="p-2.5 rounded-md border">
              <div className="text-[9px] uppercase text-muted-foreground font-mono flex items-center justify-between">
                <span>Cache hit</span>
                {cacheStatus && (
                  <Badge variant="outline" className={`${cacheStatus.color} text-[8px] h-3.5 px-1`}>
                    {cacheStatus.label}
                  </Badge>
                )}
              </div>
              <div className={`text-sm font-mono font-semibold mt-0.5 ${cacheStatus?.color ?? ""}`}>
                {h.cache_hit_ratio.toFixed(2)}%
              </div>
            </div>

            <div className="p-2.5 rounded-md border">
              <div className="text-[9px] uppercase text-muted-foreground font-mono">Deadlocks</div>
              <div
                className={`text-sm font-mono font-semibold mt-0.5 ${h.deadlocks > 0 ? "text-amber-500" : ""}`}
              >
                {h.deadlocks.toLocaleString("pt-BR")}
              </div>
              <div className="text-caption text-muted-foreground mt-0.5">acumulado desde boot</div>
            </div>

            <div className="p-2.5 rounded-md border">
              <div className="text-[9px] uppercase text-muted-foreground font-mono">Rollbacks</div>
              <div
                className={`text-sm font-mono font-semibold mt-0.5 ${rollbackPct > 5 ? "text-amber-500" : ""}`}
              >
                {h.xact_rollback.toLocaleString("pt-BR")}
              </div>
              <div className="text-caption text-muted-foreground mt-0.5">
                {rollbackPct.toFixed(2)}% do total
              </div>
            </div>

            <div className="p-2.5 rounded-md border">
              <div className="text-[9px] uppercase text-muted-foreground font-mono">Commits</div>
              <div className="text-sm font-mono font-semibold mt-0.5">
                {h.xact_commit.toLocaleString("pt-BR")}
              </div>
            </div>

            <div className="p-2.5 rounded-md border">
              <div className="text-[9px] uppercase text-muted-foreground font-mono">
                Txn mais longa
              </div>
              <div className={`text-sm font-mono font-semibold mt-0.5 ${longestTxnColor}`}>
                {longestTxnMs > 0 ? formatDuration(longestTxnMs) : "—"}
              </div>
              <div className="text-caption text-muted-foreground mt-0.5">
                idade da transação aberta
              </div>
            </div>

            <div className="p-2.5 rounded-md border">
              <div className="text-[9px] uppercase text-muted-foreground font-mono">Temp files</div>
              <div className="text-sm font-mono font-semibold mt-0.5">
                {formatBytes(h.temp_bytes)}
              </div>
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
