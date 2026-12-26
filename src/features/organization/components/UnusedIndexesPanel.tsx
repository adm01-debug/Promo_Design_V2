import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { RefreshCcw, Database, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { formatBytes } from "@/lib/format";
import { Spinner } from "@/components/ui/spinner";

type UnusedIndex = {
  schema: string;
  table_name: string;
  index_name: string;
  scans: number;
  tuples_read: number;
  tuples_fetched: number;
  size_bytes: number;
  size_pretty: string;
  is_unique: boolean;
  is_primary: boolean;
};

type Response = {
  ok: boolean;
  result: { items: UnusedIndex[]; captured_at: string; min_size_kb: number };
};

export function UnusedIndexesPanel() {
  const query = useQuery({
    queryKey: ["admin-maintenance", "unused_indexes"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke<Response>("admin-maintenance", {
        body: { action: "unused_indexes", unused_indexes_min_kb: 64 },
      });
      if (error) throw error;
      if (!data?.ok) throw new Error("Falha ao carregar índices não utilizados");
      return data.result;
    },
    staleTime: 60_000,
  });

  const items = query.data?.items ?? [];
  const totalBytes = items.reduce((sum, i) => sum + Number(i.size_bytes), 0);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-4 w-4 shrink-0" />
            Índices não utilizados
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Índices com zero scans desde o último reset de estatísticas. Considere remover para
            economizar disco e acelerar writes.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            query.refetch();
            toast.info("Atualizando…");
          }}
          disabled={query.isFetching}
          aria-label="Atualizar"
          title="Atualizar"
        >
          <RefreshCcw className="h-4.5 w-4.5" />
        </Button>
      </CardHeader>
      <CardContent>
        {query.isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner size="sm" /> Carregando…
          </div>
        ) : query.isError ? (
          <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {(query.error as Error)?.message ?? "Erro ao carregar"}
          </div>
        ) : items.length === 0 ? (
          <div className="flex items-center gap-2 rounded-md border border-success/30 bg-success/5 p-3 text-sm">
            <CheckCircle2 className="h-4 w-4 text-success" />
            Nenhum índice ocioso detectado — bom trabalho.
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {items.length} índice{items.length === 1 ? "" : "s"} ocioso
                {items.length === 1 ? "" : "s"}
              </span>
              <span>
                Total desperdiçado:{" "}
                <strong className="text-foreground">{formatBytes(totalBytes)}</strong>
              </span>
            </div>
            <div className="max-h-[420px] overflow-y-auto rounded-md border">
              <Table className="text-xs" containerClassName="max-h-none">
                <TableHeader>
                  <TableRow className="text-left">
                    <TableHead className="px-3 py-2 font-medium">Índice</TableHead>
                    <TableHead className="px-3 py-2 font-medium">Tabela</TableHead>
                    <TableHead className="px-3 py-2 text-right font-medium">Tamanho</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((idx) => (
                    <TableRow key={`${idx.schema}.${idx.index_name}`} className="border-t">
                      <TableCell className="px-3 py-2 font-mono">
                        {idx.index_name}
                        {idx.is_unique && (
                          <Badge variant="outline" className="ml-2 text-caption">
                            unique
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-muted-foreground">
                        {idx.table_name}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-right font-medium">
                        {idx.size_pretty}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="text-caption leading-[18px] text-muted-foreground">
              Dica: estatísticas acumulam desde o último reset do pg_stat_statements. Índices
              recém-criados podem aparecer aqui até serem usados.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
