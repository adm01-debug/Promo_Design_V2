import { useQuery } from "@tanstack/react-query";
import { typedRpc } from "../lib/typed-rpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Database } from "lucide-react";
import { formatBytes } from "@/lib/format";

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

