import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, AlertTriangle } from "lucide-react";
import { formatDistanceToNow, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface WriterRow {
  schema: string;
  table_name: string;
  inserts: number;
  updates: number;
  deletes: number;
  hot_updates: number;
  total_writes: number;
  hot_update_ratio: number | null;
  live_tuples: number;
  dead_tuples: number;
  last_autovacuum: string | null;
  last_autoanalyze: string | null;
  autovacuum_count: number;
  autoanalyze_count: number;
}

interface TopWritersResponse {
  ok: boolean;
  result: { items: WriterRow[]; captured_at: string };
}

const nf = new Intl.NumberFormat("pt-BR");

function relative(ts: string | null): string {
  if (!ts) return "nunca";
  try {
    return formatDistanceToNow(parseISO(ts), { addSuffix: true, locale: ptBR });
  } catch {
    return "—";
  }
}

export function TopWritersPanel() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-maintenance", "top_writers"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke<TopWritersResponse>(
        "admin-maintenance",
        { body: { action: "top_writers" } },
      );
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });

  const items = data?.result?.items ?? [];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="font-semibold flex items-center gap-2">
          <TrendingUp className="h-4 w-4 shrink-0" /> Tabelas mais gravadas (ajuste da limpeza
          automática)
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Spinner size="md" className="text-muted-foreground" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">Sem atividade de escrita registrada.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table className="text-xs" containerClassName="max-h-none">
              <TableHeader>
                <TableRow className="border-b text-left text-muted-foreground">
                  <TableHead className="py-2 pr-3 font-medium">Tabela</TableHead>
                  <TableHead className="py-2 pr-3 font-medium text-right">Writes</TableHead>
                  <TableHead className="py-2 pr-3 font-medium text-right">
                    INS / UPD / DEL
                  </TableHead>
                  <TableHead className="py-2 pr-3 font-medium text-right">HOT %</TableHead>
                  <TableHead className="py-2 pr-3 font-medium text-right">Dead</TableHead>
                  <TableHead className="py-2 pr-3 font-medium">Última limpeza automática</TableHead>
                  <TableHead className="py-2 pr-3 font-medium">Último autoanalyze</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((r) => {
                  const hotLow =
                    r.hot_update_ratio !== null && r.updates > 100 && r.hot_update_ratio < 30;
                  return (
                    <TableRow key={r.table_name} className="border-b last:border-none">
                      <TableCell className="py-2 pr-3 font-mono">{r.table_name}</TableCell>
                      <TableCell className="py-2 pr-3 text-right font-medium">
                        {nf.format(r.total_writes)}
                      </TableCell>
                      <TableCell className="py-2 pr-3 text-right text-muted-foreground">
                        {nf.format(r.inserts)} / {nf.format(r.updates)} / {nf.format(r.deletes)}
                      </TableCell>
                      <TableCell className="py-2 pr-3 text-right">
                        {r.hot_update_ratio === null ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <Badge variant={hotLow ? "destructive" : "secondary"} className="gap-1">
                            {hotLow && <AlertTriangle className="h-4 w-4 shrink-0" />}
                            {r.hot_update_ratio}%
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="py-2 pr-3 text-right text-muted-foreground">
                        {nf.format(r.dead_tuples)}
                      </TableCell>
                      <TableCell className="py-2 pr-3 text-muted-foreground">
                        {relative(r.last_autovacuum)}
                        {r.autovacuum_count > 0 && (
                          <span className="ml-1 text-caption">({r.autovacuum_count}x)</span>
                        )}
                      </TableCell>
                      <TableCell className="py-2 pr-3 text-muted-foreground">
                        {relative(r.last_autoanalyze)}
                        {r.autoanalyze_count > 0 && (
                          <span className="ml-1 text-caption">({r.autoanalyze_count}x)</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <p className="mt-3 text-caption text-muted-foreground">
              HOT % baixo (&lt;30%) em tabelas com muitos updates indica falta de{" "}
              <code>fillfactor</code> ou índices demais — considere reduzir índices ou ajustar{" "}
              <code>fillfactor</code> para 80–90.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
