import { useQuery } from "@tanstack/react-query";
import { typedRpc } from "../lib/typed-rpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Database } from "lucide-react";

interface IndexBloatRow {
  schema_name: string;
  table_name: string;
  index_name: string;
  index_size_bytes: number;
  index_size_pretty: string;
  estimated_bloat_bytes: number | null;
  estimated_bloat_pct: number | null;
  index_scans: number;
  is_unique: boolean;
  is_primary: boolean;
  severity: "ok" | "warning" | "critical" | "unknown";
  is_estimated: boolean;
}

const TONE: Record<IndexBloatRow["severity"], string> = {
  ok: "bg-emerald-500/10 text-emerald-500 border-emerald-500/30",
  warning: "bg-amber-500/10 text-amber-500 border-amber-500/30",
  critical: "bg-destructive/10 text-destructive border-destructive/30",
  unknown: "bg-muted text-muted-foreground border-border",
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} kB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function IndexBloatPanel() {
  const query = useQuery({
    queryKey: ["index-bloat-estimate"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await typedRpc<IndexBloatRow[]>("get_index_bloat_estimate", {
        _min_bytes: 1048576,
        _limit: 30,
      });
      if (error) throw error;
      return (data as IndexBloatRow[]) ?? [];
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Database className="h-4 w-4" /> Bloat em índices
        </CardTitle>
      </CardHeader>
      <CardContent>
        {query.isLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm py-4">
            <Loader2 className="h-4 w-4 animate-spin" /> Analisando índices…
          </div>
        ) : query.isError ? (
          <p className="text-sm text-destructive">
            Falha ao carregar. Apenas owner/admin têm acesso.
          </p>
        ) : (query.data?.length ?? 0) === 0 ? (
          <p className="text-xs text-muted-foreground">
            Nenhum índice acima do limite mínimo (1 MB).
          </p>
        ) : (
          <div className="space-y-1.5">
            {(query.data ?? []).map((r) => (
              <div
                key={`${r.schema_name}.${r.index_name}`}
                className="flex items-center justify-between gap-2 p-2 rounded-md border text-xs"
              >
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="font-mono truncate">{r.index_name}</span>
                  <span className="text-caption text-muted-foreground truncate">
                    {r.schema_name}.{r.table_name}
                    {r.is_primary && " · PK"}
                    {r.is_unique && !r.is_primary && " · UNIQUE"}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono shrink-0">
                  <span className="text-muted-foreground">{r.index_size_pretty}</span>
                  <span className="text-muted-foreground">·</span>
                  <span
                    className={
                      r.severity === "critical"
                        ? "text-destructive"
                        : r.severity === "warning"
                          ? "text-amber-500"
                          : "text-muted-foreground"
                    }
                  >
                    {r.estimated_bloat_bytes === null
                      ? "não medido"
                      : `${formatBytes(r.estimated_bloat_bytes)} (${r.estimated_bloat_pct ?? 0}%)`}
                  </span>
                  <span className="text-muted-foreground">·</span>
                  <span className="text-muted-foreground">
                    {r.index_scans.toLocaleString("pt-BR")} scans
                  </span>
                  <Badge variant="outline" className={TONE[r.severity]}>
                    {r.severity === "critical"
                      ? "crítico"
                      : r.severity === "warning"
                        ? "aviso"
                        : r.severity === "unknown"
                          ? "sem medição"
                          : "ok"}
                  </Badge>
                </div>
              </div>
            ))}
            <p className="text-caption leading-[18px] text-muted-foreground pt-2">
              {(query.data ?? []).some((r) => r.is_estimated)
                ? "Medição real indisponível (extensão pgstattuple ausente); os valores aparecem como “não medido”."
                : "Medido via pgstattuple/pgstatindex: páginas mortas e espaço livre por índice. Rode "}
              <code className="font-mono">REINDEX INDEX CONCURRENTLY</code> em índices grandes com
              poucos scans.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
