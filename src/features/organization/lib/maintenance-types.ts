/** Tipos do payload da edge function admin-maintenance, compartilhados entre os painéis. */

export interface TableSize {
  table: string;
  total_bytes: number;
  table_bytes: number;
  index_bytes: number;
  row_estimate: number;
}

export interface GrowthRow {
  table: string;
  current_bytes: number;
  previous_bytes: number | null;
  delta_bytes: number | null;
  delta_pct: number | null;
  current_rows: number;
  previous_rows: number | null;
  delta_rows: number | null;
  latest_at: string;
  previous_at: string | null;
}
