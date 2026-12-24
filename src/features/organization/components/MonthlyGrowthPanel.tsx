import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Loader2, Trophy } from "lucide-react";
import { formatBytes } from "@/lib/format";

interface GrowthRow {
  table: string;
  current_bytes: number;
  previous_bytes: number | null;
  delta_bytes: number | null;
  delta_pct: number | null;
  current_rows: number;
  previous_rows: number | null;
  delta_rows: number | null;
}

