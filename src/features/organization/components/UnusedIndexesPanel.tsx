import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, RefreshCcw, Database, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { formatBytes } from "@/lib/format";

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

