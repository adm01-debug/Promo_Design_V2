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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Wrench, AlertCircle, Play, Zap } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Spinner } from "@/components/ui/spinner";
import { mensagemErro } from "@/lib/mensagem-erro";

interface VacuumItem {
  schema: string;
  table_name: string;
  live_tuples: number;
  dead_tuples: number;
  modified_since_analyze: number;
  last_vacuum: string | null;
  last_autovacuum: string | null;
  last_analyze: string | null;
  last_autoanalyze: string | null;
  vacuum_count: number;
  autovacuum_count: number;
  analyze_count: number;
  autoanalyze_count: number;
  days_since_vacuum: number;
  days_since_analyze: number;
  dead_ratio: number;
  total_bytes: number;
  total_pretty: string;
  priority_score: number;
  status: "ok" | "warning" | "critical";
}

function fmtDate(d: string | null): string {
  if (!d) return "nunca";
  try {
    return formatDistanceToNow(parseISO(d), { addSuffix: true, locale: ptBR });
  } catch {
    return "—";
  }
}

function statusVariant(s: string): "default" | "secondary" | "destructive" {
  if (s === "critical") return "destructive";
  if (s === "warning") return "secondary";
  return "default";
}

export function VacuumHealthPanel() {
  const qc = useQueryClient();
  const [running, setRunning] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["admin-maintenance", "vacuum_health"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("admin-maintenance", {
        body: { action: "vacuum_health" },
      });
      if (error) throw error;
      return data as { ok: boolean; result: { items: VacuumItem[]; captured_at: string } };
    },
    staleTime: 60_000,
    refetchInterval: 300_000,
  });

  const runVacuum = async (table: string, mode: "standard" | "analyze" | "full") => {
    setRunning(`${table}:${mode}`);
    try {
      const { data, error } = await supabase.functions.invoke("admin-maintenance", {
        body: { action: "manual_vacuum", vacuum_table: table, vacuum_mode: mode },
      });
      if (error) throw error;
      const dur = data?.result?.duration_ms;
      toast.success(`VACUUM ${mode} em ${table} concluído${dur ? ` (${dur}ms)` : ""}`);
      qc.invalidateQueries({ queryKey: ["admin-maintenance", "vacuum_health"] });
    } catch (err) {
      toast.error(mensagemErro(err, "rodar a manutenção do banco"));
    } finally {
      setRunning(null);
    }
  };

  const items = query.data?.result.items ?? [];
  const critical = items.filter((i) => i.status === "critical").length;
  const warning = items.filter((i) => i.status === "warning").length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wrench className="h-4 w-4 shrink-0" />
          Saúde da limpeza automática do banco
          {items.length > 0 && (
            <>
              <Badge variant="destructive" className="ml-2">
                {critical} crítico
              </Badge>
              <Badge variant="secondary">{warning} atenção</Badge>
            </>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {query.isLoading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner size="sm" /> Carregando saúde da limpeza automática…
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

        {items.length > 0 && (
          <div className="overflow-x-auto">
            <Table className="text-xs" containerClassName="max-h-none">
              <TableHeader>
                <TableRow className="text-left border-b">
                  <TableHead className="py-2 pr-3">Tabela</TableHead>
                  <TableHead className="py-2 pr-3">Tamanho</TableHead>
                  <TableHead className="py-2 pr-3">Vivos / Mortos</TableHead>
                  <TableHead className="py-2 pr-3">% mortos</TableHead>
                  <TableHead className="py-2 pr-3">Último vacuum</TableHead>
                  <TableHead className="py-2 pr-3">Último analyze</TableHead>
                  <TableHead className="py-2 pr-3">Status</TableHead>
                  <TableHead className="py-2 pr-3">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.slice(0, 20).map((i) => {
                  const busy = running?.startsWith(`${i.table_name}:`);
                  return (
                    <TableRow key={i.table_name} className="border-b last:border-0">
                      <TableCell className="py-2 pr-3 font-mono">{i.table_name}</TableCell>
                      <TableCell className="py-2 pr-3">{i.total_pretty}</TableCell>
                      <TableCell className="py-2 pr-3">
                        {i.live_tuples.toLocaleString("pt-BR")} /{" "}
                        <span className={i.dead_tuples > 1000 ? "text-destructive" : ""}>
                          {i.dead_tuples.toLocaleString("pt-BR")}
                        </span>
                      </TableCell>
                      <TableCell className="py-2 pr-3">{i.dead_ratio}%</TableCell>
                      <TableCell className="py-2 pr-3">
                        {fmtDate(i.last_autovacuum ?? i.last_vacuum)}
                      </TableCell>
                      <TableCell className="py-2 pr-3">
                        {fmtDate(i.last_autoanalyze ?? i.last_analyze)}
                      </TableCell>
                      <TableCell className="py-2 pr-3">
                        <Badge variant={statusVariant(i.status)}>{i.status}</Badge>
                      </TableCell>
                      <TableCell className="py-2 pr-3">
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => runVacuum(i.table_name, "standard")}
                            title="VACUUM padrão"
                          >
                            {busy && running === `${i.table_name}:standard` ? (
                              <Spinner size="sm" />
                            ) : (
                              <Play className="h-4 w-4 shrink-0" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => runVacuum(i.table_name, "analyze")}
                            title="VACUUM + ANALYZE"
                          >
                            A
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={busy}
                                aria-label={`VACUUM FULL em ${i.table_name}`}
                                title="VACUUM FULL (bloqueia a tabela)"
                              >
                                <Zap className="h-4 w-4 shrink-0" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Executar VACUUM FULL?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  VACUUM FULL em <b>{i.table_name}</b> reescreve toda a tabela e
                                  bloqueia leituras e escritas durante a operação. Use apenas fora
                                  do horário de pico.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  variant="destructive"
                                  onClick={() => runVacuum(i.table_name, "full")}
                                >
                                  Executar VACUUM FULL
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
