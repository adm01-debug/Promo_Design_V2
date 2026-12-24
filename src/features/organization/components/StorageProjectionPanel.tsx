import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Rocket, Loader2, AlertTriangle } from "lucide-react";
import { formatBytes } from "@/lib/format";

interface SizeHistoryRow {
  table_name: string;
  captured_at: string;
  total_bytes: number;
}

