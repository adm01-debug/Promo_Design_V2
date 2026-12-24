import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, GitBranch, AlertCircle, Bell } from "lucide-react";
import { toast } from "sonner";
import { formatBytes } from "@/lib/format";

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

