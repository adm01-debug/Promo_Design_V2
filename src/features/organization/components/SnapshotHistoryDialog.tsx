import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { Loader2, LineChart, TrendingUp, TrendingDown, Minus, RefreshCcw, X } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatBytes } from "@/lib/format";

interface SnapshotRow {
  id: string;
  table_name: string;
  total_bytes: number;
  table_bytes: number;
  index_bytes: number;
  row_estimate: number;
  captured_at: string;
}

interface SnapshotsResponse {
  ok: true;
  rows: SnapshotRow[];
  total: number;
  page: number;
  page_size: number;
  tables: string[];
}

const ALL_TABLES = "__all__";

