import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { GitBranch, AlertCircle, Bell } from "lucide-react";
import { toast } from "sonner";
import { formatBytes } from "@/lib/format";
import { Spinner } from "@/components/ui/spinner";
import { mensagemErro } from "@/lib/mensagem-erro";
import { plural } from "@/lib/plural";

interface Replica {
  pid: number;
  user_name: string | null;
  application_name: string | null;
  client_addr: string | null;
  state: string | null;
  sync_state: string | null;
  uptime_seconds: number | null;
  sent_lag_bytes: number | null;
  write_lag_bytes: number | null;
  flush_lag_bytes: number | null;
  replay_lag_bytes: number | null;
  write_lag_ms: number | null;
  flush_lag_ms: number | null;
  replay_lag_ms: number | null;
  status: "ok" | "warning" | "critical";
}

interface Slot {
  slot_name: string;
  slot_type: string;
  database: string | null;
  active: boolean;
  restart_lsn: string | null;
  confirmed_flush_lsn: string | null;
  retained_bytes: number | null;
  status: "ok" | "warning" | "critical";
}

interface ReplicationResult {
  replicas: Replica[];
  slots: Slot[];
  wal: { current_wal_lsn: string; wal_insert_lsn: string };
  captured_at: string;
}

function statusVariant(s: string): "default" | "secondary" | "destructive" {
  if (s === "critical") return "destructive";
  if (s === "warning") return "secondary";
  return "default";
}

export function ReplicationStatusPanel() {
  const qc = useQueryClient();
  const [checking, setChecking] = useState(false);
  const query = useQuery({
    queryKey: ["admin-maintenance", "replication_status"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("admin-maintenance", {
        body: { action: "replication_status" },
      });
      if (error) throw error;
      return data as { ok: boolean; result: ReplicationResult };
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const result = query.data?.result;

  const checkSlots = async () => {
    setChecking(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-maintenance", {
        body: { action: "check_replication_slot_alerts" },
      });
      if (error) throw error;
      const r = data?.result;
      toast.success(
        `Slots verificados: ${r?.slots_flagged ?? 0} sinalizados, ${r?.alerts_created ?? 0} alertas criados`,
      );
      qc.invalidateQueries({ queryKey: ["admin-maintenance", "replication_status"] });
    } catch (err) {
      toast.error(mensagemErro(err, "verificar a replicação"));
    } finally {
      setChecking(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 shrink-0" />
            Replicação e WAL
            {result && (
              <Badge variant="outline" className="ml-2">
                {plural(result.replicas.length, "réplica", "réplicas")} ·{" "}
                {plural(result.slots.length, "slot", "slots")}
              </Badge>
            )}
          </CardTitle>
          <Button size="sm" variant="outline" onClick={checkSlots} disabled={checking}>
            <Bell className="h-4 w-4 " />
            Verificar slots agora
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {query.isLoading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner size="sm" /> Carregando status de replicação…
          </div>
        )}

        {query.isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <AlertTitle>Falha ao carregar</AlertTitle>
            <AlertDescription>
              {(query.error as Error)?.message ?? "Erro desconhecido"}
            </AlertDescription>
          </Alert>
        )}

        {result && (
          <>
            <div className="text-xs text-muted-foreground font-mono">
              WAL atual: {result.wal.current_wal_lsn} · insert: {result.wal.wal_insert_lsn}
            </div>

            <div>
              <div className="text-sm font-medium mb-2">Réplicas conectadas</div>
              {result.replicas.length === 0 ? (
                <div className="text-sm text-muted-foreground">
                  Nenhuma réplica conectada no momento.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table className="text-xs" containerClassName="max-h-none">
                    <TableHeader>
                      <TableRow className="text-left border-b">
                        <TableHead className="py-2 pr-3">App</TableHead>
                        <TableHead className="py-2 pr-3">Estado</TableHead>
                        <TableHead className="py-2 pr-3">Sync</TableHead>
                        <TableHead className="py-2 pr-3">Replay lag</TableHead>
                        <TableHead className="py-2 pr-3">Flush lag</TableHead>
                        <TableHead className="py-2 pr-3">Write lag</TableHead>
                        <TableHead className="py-2 pr-3">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.replicas.map((r) => (
                        <TableRow key={r.pid} className="border-b last:border-0">
                          <TableCell className="py-2 pr-3 font-mono">
                            {r.application_name ?? r.pid}
                          </TableCell>
                          <TableCell className="py-2 pr-3">{r.state ?? "—"}</TableCell>
                          <TableCell className="py-2 pr-3">{r.sync_state ?? "—"}</TableCell>
                          <TableCell className="py-2 pr-3">
                            {formatBytes(r.replay_lag_bytes)}{" "}
                            {r.replay_lag_ms != null && (
                              <span className="text-muted-foreground">({r.replay_lag_ms}ms)</span>
                            )}
                          </TableCell>
                          <TableCell className="py-2 pr-3">
                            {formatBytes(r.flush_lag_bytes)}
                          </TableCell>
                          <TableCell className="py-2 pr-3">
                            {formatBytes(r.write_lag_bytes)}
                          </TableCell>
                          <TableCell className="py-2 pr-3">
                            <Badge variant={statusVariant(r.status)}>{r.status}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>

            <div>
              <div className="text-sm font-medium mb-2">Slots de replicação</div>
              {result.slots.length === 0 ? (
                <div className="text-sm text-muted-foreground">
                  Nenhum slot de replicação configurado.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table className="text-xs" containerClassName="max-h-none">
                    <TableHeader>
                      <TableRow className="text-left border-b">
                        <TableHead className="py-2 pr-3">Slot</TableHead>
                        <TableHead className="py-2 pr-3">Tipo</TableHead>
                        <TableHead className="py-2 pr-3">Ativo</TableHead>
                        <TableHead className="py-2 pr-3">WAL retido</TableHead>
                        <TableHead className="py-2 pr-3">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.slots.map((s) => (
                        <TableRow key={s.slot_name} className="border-b last:border-0">
                          <TableCell className="py-2 pr-3 font-mono">{s.slot_name}</TableCell>
                          <TableCell className="py-2 pr-3">{s.slot_type}</TableCell>
                          <TableCell className="py-2 pr-3">{s.active ? "sim" : "não"}</TableCell>
                          <TableCell className="py-2 pr-3">
                            {formatBytes(s.retained_bytes)}
                          </TableCell>
                          <TableCell className="py-2 pr-3">
                            <Badge variant={statusVariant(s.status)}>{s.status}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
