import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HeartPulse, Loader2, RefreshCcw, AlertTriangle } from "lucide-react";
import { formatBytes } from "@/lib/format";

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

