import { useState } from "react";
import { Button } from "@/components/ui/button";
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
import { FilterChip } from "@/components/FilterChip";
import { PageTitle } from "../../../components/PageHeader";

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
  const {
    state,
    setSort,
    setOcrOnly,
    setSizeRange,
    setUpdatedRange,
    setCustomSize,
    setTags,
    setTagsMode,
  } = filters;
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
          <PageTitle>
            <FolderArchive className="w-6 h-6 shrink-0" />
            Biblioteca (DAM)
          </PageTitle>
          <p className="text-sm text-muted-foreground">
            Logos, artes, fotos e mockups da organização
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canUpload && (
            <Button size="sm" onClick={onOpenUpload}>
              <Plus className="w-4 h-4 " /> Enviar arquivo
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
            <RotateCcw className="w-4 h-4 shrink-0" />
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {state.sort !== "created_desc" && state.sort !== "relevance" && (
          <FilterChip
            active
            onRemove={() => setSort("created_desc")}
            removeLabel="Remover ordenação aplicada"
          >
            Ordenação: {SORT_OPTIONS.find((o) => o.value === state.sort)?.label ?? state.sort}
          </FilterChip>
        )}
        {state.tags.length > 0 && (
          <FilterChip active onRemove={() => setTags([])} removeLabel="Remover filtro de tags">
            Tags: {state.tags.join(", ")}
          </FilterChip>
        )}
        {state.tags.length > 1 && (
          <FilterChip
            active
            onClick={() => setTagsMode(state.tagsMode === "all" ? "any" : "all")}
            title="Alternar entre exigir todas as tags ou qualquer uma"
          >
            {state.tagsMode === "all" ? "Com todas as tags" : "Com qualquer tag"}
          </FilterChip>
        )}
        <SavedSearchesMenu
          currentFilters={currentSavedFilters}
          onApply={(snap) => {
            filters.setSearch(snap.search ?? "");
            filters.setAssetTypes(snap.assetTypes ?? []);
            filters.setClientId((snap.clientId as string) ?? "all");
            filters.setTags(snap.tags ?? []);
            filters.setTagsMode(snap.tagsMode ?? "all");
            filters.setIncludeArchived(Boolean(snap.includeArchived));
            filters.setSort((snap.sort as SortValue) ?? "created_desc");
          }}
        />
        <Select
          value={state.updatedRange}
          onValueChange={(v) => setUpdatedRange(v as UpdatedRangeKey)}
        >
          <SelectTrigger className="h-9 w-[150px]" aria-label="Filtrar por data de modificação">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {UPDATED_RANGE_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={state.customSize ? "custom" : state.sizeRange}
          onValueChange={(v) => {
            if (v === "custom") return;
            setCustomSize(null);
            setSizeRange(v as SizeRangeKey);
          }}
        >
          <SelectTrigger className="h-9 w-[160px]" aria-label="Filtrar por tamanho do arquivo">
            <HardDrive className="w-4.5 h-4.5 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SIZE_RANGE_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
            {state.customSize && <SelectItem value="custom">Personalizado</SelectItem>}
          </SelectContent>
        </Select>
        <SizeRangeFilter value={state.customSize} onChange={setCustomSize} className="h-9" />
        <Button variant="outline" size="sm" onClick={handleCopyLink} data-testid="dam-copy-link">
          <Link2 className="w-4 h-4 " />
          {copiedLink ? "Copiado!" : "Compartilhar"}
        </Button>
        <Button variant="outline" size="sm" onClick={onOpenActivity}>
          <History className="w-4 h-4 " />
          Atividade
        </Button>
        <LibraryExportMenu
          assets={assets}
          clients={clients}
          total={total}
          organizationId={organizationId}
          filters={state}
          filtersSummary={currentSavedFilters}
        />
        <Toggle
          pressed={quickPreview.enabled}
          onPressedChange={quickPreview.toggleEnabled}
          size="sm"
          variant="outline"
        >
          <PanelRight className="w-4 h-4 " />
          Prévia
        </Toggle>
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              pressed={state.ocrOnly}
              onPressedChange={setOcrOnly}
              size="sm"
              variant="outline"
              disabled={debouncedSearch.trim().length < MIN_SEARCH_LENGTH}
            >
              <ScanText className="w-4 h-4 " />
              Só OCR
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>
            Mostrar apenas resultados encontrados pelo texto interno (OCR)
          </TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}
