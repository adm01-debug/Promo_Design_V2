import JSZip from "jszip";
import { format } from "date-fns";
import jsPDF from "jspdf";
import type { Asset } from "../hooks/use-assets";
import type { Client } from "@/features/clients/hooks/use-clients";
import { getAssetSignedUrl } from "./asset-urls";
import { buildFilterRows, type AssetsPdfFiltersSummary } from "./asset-pdf";
import { formatBytes } from "@/lib/format";

function escape(value: string): string {
  if (/[",\n;]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/** All available CSV columns. Order here defines default column order. */
export const CSV_COLUMNS = [
  { id: "id", label: "ID", get: (a: Asset) => a.id },
  { id: "name", label: "Nome", get: (a: Asset) => a.name },
  { id: "type", label: "Tipo", get: (a: Asset) => a.asset_type },
  { id: "client", label: "Cliente", get: (a: Asset, c: string) => c },
  { id: "version", label: "Versão", get: (a: Asset) => String(a.version ?? "") },
  {
    id: "file_size",
    label: "Tamanho (bytes)",
    get: (a: Asset) => (a.file_size != null ? String(a.file_size) : ""),
  },
  { id: "mime_type", label: "MIME", get: (a: Asset) => a.mime_type ?? "" },
  { id: "tags", label: "Tags", get: (a: Asset) => (a.tags ?? []).join("|") },
  {
    id: "colors",
    label: "Cores dominantes",
    get: (a: Asset) => (a.dominant_colors ?? []).join("|"),
  },
  {
    id: "width",
    label: "Largura (px)",
    get: (a: Asset) => (a.width != null ? String(a.width) : ""),
  },
  {
    id: "height",
    label: "Altura (px)",
    get: (a: Asset) => (a.height != null ? String(a.height) : ""),
  },
  { id: "description", label: "Descrição", get: (a: Asset) => a.description ?? "" },
  { id: "ocr_status", label: "OCR status", get: (a: Asset) => a.ocr_status ?? "" },
  { id: "is_archived", label: "Arquivado", get: (a: Asset) => (a.is_archived ? "true" : "false") },
  { id: "created_at", label: "Criado em", get: (a: Asset) => a.created_at },
  { id: "updated_at", label: "Atualizado em", get: (a: Asset) => a.updated_at },
  { id: "storage_path", label: "Caminho", get: (a: Asset) => a.file_path },
] as const;

export type CsvColumnId = (typeof CSV_COLUMNS)[number]["id"];

/** Default column selection — matches the original BASE_HEADERS order. */
export const DEFAULT_CSV_COLUMNS: CsvColumnId[] = [
  "id",
  "name",
  "type",
  "client",
  "version",
  "file_size",
  "mime_type",
  "tags",
  "colors",
  "is_archived",
  "created_at",
  "updated_at",
  "storage_path",
];

/** Headers used by the ZIP manifest (always full, independent of UI column choice). */
const BASE_HEADERS = DEFAULT_CSV_COLUMNS;

function pickColumns(ids: CsvColumnId[]): (typeof CSV_COLUMNS)[number][] {
  const map = new Map(CSV_COLUMNS.map((c) => [c.id, c] as const));
  const picked: (typeof CSV_COLUMNS)[number][] = [];
  for (const id of ids) {
    const col = map.get(id);
    if (col) picked.push(col);
  }
  return picked.length > 0 ? picked : [...CSV_COLUMNS];
}

function rowFor(asset: Asset, clientName: string, cols?: CsvColumnId[]): string[] {
  const columns = pickColumns(cols ?? DEFAULT_CSV_COLUMNS);
  return columns.map((c) => c.get(asset, clientName));
}

function headersFor(cols?: CsvColumnId[]): string[] {
  const columns = pickColumns(cols ?? DEFAULT_CSV_COLUMNS);
  return columns.map((c) => c.id);
}

function clientName(asset: Asset, clientMap: Map<string, string>): string {
  if (!asset.client_id) return "";
  return clientMap.get(asset.client_id) ?? "";
}

export function buildAssetsCsv(
  assets: Asset[],
  clients: Client[],
  columns?: CsvColumnId[],
): string {
  const map = new Map(clients.map((c) => [c.id, c.name]));
  const header = headersFor(columns).join(",");
  const lines = assets.map((a) => rowFor(a, clientName(a, map), columns).map(escape).join(","));
  return [header, ...lines].join("\n");
}

/**
 * Builds the same CSV but with a block of metadata lines on top, each prefixed
 * with `# ` so spreadsheet apps that don't understand the comment convention
 * still surface them as a leading text row instead of mis-parsing the schema.
 *
 * Layout:
 *   # Biblioteca de Assets — Exportação
 *   # Gerado em 22/04/2026 19:46
 *   # Busca: "logo demo"
 *   # Tipos: Logo, Arte
 *   # ...
 *   # ---
 *   id,name,type,...
 *   ...
 */
export function buildAssetsCsvWithMetadata(
  assets: Asset[],
  clients: Client[],
  filters: AssetsPdfFiltersSummary,
  columns?: CsvColumnId[],
): string {
  const generatedAt = format(new Date(), "dd/MM/yyyy HH:mm");
  const meta: string[] = ["# Biblioteca de Assets — Exportação", `# Gerado em ${generatedAt}`];
  for (const [label, value] of buildFilterRows(filters)) {
    // Escape line breaks inside values so each metadata line is exactly one row.
    const safeValue = String(value).replace(/[\r\n]+/g, " ");
    meta.push(`# ${label}: ${safeValue}`);
  }
  meta.push("# ---");
  return [...meta, buildAssetsCsv(assets, clients, columns)].join("\n");
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function safeName(name: string): string {
  return (
    name
      .replace(/[/\\?%*:|"<>]/g, "_")
      .replace(/\s+/g, "_")
      .slice(0, 120) || "asset"
  );
}

