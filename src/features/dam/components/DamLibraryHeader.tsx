import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { History, Link2, ScanText, Plus, RotateCcw, FolderArchive, PanelRight } from "lucide-react";
import { SavedSearchesMenu } from "./SavedSearchesMenu";
import { LibraryExportMenu } from "./LibraryExportMenu";
import { Toggle } from "@/components/ui/toggle";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HardDrive } from "lucide-react";
import { SizeRangeFilter } from "./SizeRangeFilter";
import { MIN_SEARCH_LENGTH } from "../hooks/use-assets";
import { SORT_OPTIONS, SIZE_RANGE_OPTIONS, UPDATED_RANGE_OPTIONS } from "../lib/dam-constants";
import type { SizeRangeKey, UpdatedRangeKey } from "../lib/dam-constants";
import type { UseDamFiltersReturn } from "../hooks/use-dam-filters";
import type { Asset, AssetType } from "../hooks/use-assets";
import type { SortValue } from "../lib/dam-constants";
import type { Client } from "@/features/clients/hooks/use-clients";

interface Props {
  filters: UseDamFiltersReturn;
  canUpload: boolean;
  onOpenUpload: () => void;
  onOpenActivity: () => void;
  onOpenBatchOcr: () => void;
  onOpenReset: () => void;
  quickPreview: { enabled: boolean; toggleEnabled: () => void };
  assets: Asset[];
  clients: Client[];
  total: number;
  ocrFilteredOut: number;
  debouncedSearch: string;
  organizationId: string;
}

export function DamLibraryHeader({
  filters,
  canUpload,
  onOpenUpload,
  onOpenActivity,
  onOpenReset,
  quickPreview,
  assets,
  clients,
  total,
  debouncedSearch,
  organizationId,
}: Props) {
  const { state, setSort, setOcrOnly, setSizeRange, setUpdatedRange, setCustomSize } = filters;
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyLink = async () => {
    try {
      const url = typeof window !== "undefined" ? window.location.href : "";
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch (err) {
      console.warn("Failed to copy link:", err);
    }
  };

  const currentSavedFilters = {
    _v: 1 as const,
    search: debouncedSearch.trim(),
    assetTypes: state.assetTypes as AssetType[],
    clientId: state.clientId,
    tags: state.tags,
    tagsMode: state.tagsMode,
    includeArchived: state.includeArchived,
    sort: state.sort as SortValue,
  };

  return (
    <header className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-title font-bold flex items-center gap-2">
            <FolderArchive className="w-6 h-6 shrink-0" />
            Biblioteca de Assets
          </h1>
          <p className="text-sm text-muted-foreground">
            Logos, artes, fotos e mockups da organização
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canUpload && (
            <Button size="sm" onClick={onOpenUpload}>
              <Plus className="w-4 h-4 mr-2" /> Novo asset
            </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9"
            onClick={onOpenReset}
            aria-label="Redefinir preferências da biblioteca"
            data-testid="dam-reset-preferences"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {state.sort !== "created_desc" && state.sort !== "relevance" && (
          <Badge
            variant="outline"
            className="gap-1 pr-1 border-dashed cursor-pointer hover:bg-muted/40 transition"
            onClick={() => setSort("created_desc")}
            role="button"
          >
            <span className="text-xs">
              Ordenação: {SORT_OPTIONS.find((o) => o.value === state.sort)?.label ?? state.sort}
            </span>
          </Badge>
        )}
      </div>
    </header>
  );
}
