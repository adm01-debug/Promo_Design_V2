import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Filter, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Asset, AssetType } from "../hooks/use-assets";
import type { DamFiltersState } from "../hooks/use-dam-filters";
import { FilterChip } from "@/components/FilterChip";
import { diagnoseAssetRemoval, type DiagnosisCauseKind } from "../lib/filter-diagnosis";

const TYPE_LABELS: Record<AssetType, string> = {
  logo: "Logo",
  art: "Arte",
  photo: "Foto",
  mockup: "Mockup",
  document: "Documento",
  other: "Outro",
};

interface FilterChipItem {
  kind: DiagnosisCauseKind;
  label: string;
  /** When true, this filter is most likely excluding the asset. */
  suspect: boolean;
  onClear?: () => void;
}

interface Props {
  state: DamFiltersState;
  activeAsset: Asset | null;
  clientNameById?: Record<string, string>;
  onClearAssetTypes: () => void;
  onClearClient: () => void;
  onClearTags: () => void;
  onClearSearch: () => void;
  onClearArchived: () => void;
  onResetAll: () => void;
}

/**
 * Compact panel that summarizes every active filter and visually flags
 * which ones are most likely excluding the currently active asset, based on
 * the same heuristic used by `diagnoseAssetRemoval`.
 */
export function ActiveFiltersSummaryPanel({
  state,
  activeAsset,
  clientNameById,
  onClearAssetTypes,
  onClearClient,
  onClearTags,
  onClearSearch,
  onClearArchived,
  onResetAll,
}: Props) {
  const [open, setOpen] = useState(true);

  // Suspect kinds = the ones diagnoseAssetRemoval would emit for this asset.
  const suspectKinds = useMemo<Set<DiagnosisCauseKind>>(() => {
    if (!activeAsset) return new Set();
    const causes = diagnoseAssetRemoval(activeAsset, state, { clientNameById });
    return new Set(causes.map((c) => c.kind));
  }, [activeAsset, state, clientNameById]);

  const chips = useMemo<FilterChipItem[]>(() => {
    const items: FilterChipItem[] = [];

    if (state.search.trim()) {
      items.push({
        kind: "search",
        label: `Busca: "${state.search.trim()}"`,
        suspect: suspectKinds.has("search"),
        onClear: onClearSearch,
      });
    }

    if (state.assetTypes.length > 0) {
      items.push({
        kind: "assetTypes",
        label: `Tipos: ${state.assetTypes.map((t) => TYPE_LABELS[t]).join(", ")}`,
        suspect: suspectKinds.has("assetTypes"),
        onClear: onClearAssetTypes,
      });
    }

    if (state.clientId !== "all") {
      const label =
        state.clientId === "none"
          ? "Cliente: sem cliente"
          : `Cliente: ${clientNameById?.[state.clientId] ?? "selecionado"}`;
      items.push({
        kind: "clientId",
        label,
        suspect: suspectKinds.has("clientId"),
        onClear: onClearClient,
      });
    }

    if (state.tags.length > 0) {
      const mode = state.tagsMode === "all" ? "todas" : "qualquer";
      items.push({
        kind: "tags",
        label: `Tags (${mode}): ${state.tags.join(", ")}`,
        suspect: suspectKinds.has("tags"),
        onClear: onClearTags,
      });
    }

    if (!state.includeArchived) {
      items.push({
        kind: "includeArchived",
        label: "Ocultar arquivados",
        suspect: suspectKinds.has("includeArchived"),
        onClear: onClearArchived,
      });
    }

    return items;
  }, [
    state,
    suspectKinds,
    clientNameById,
    onClearSearch,
    onClearAssetTypes,
    onClearClient,
    onClearTags,
    onClearArchived,
  ]);

  if (chips.length === 0) return null;

  const suspectCount = chips.filter((c) => c.suspect).length;

  return (
    <div className="border-b border-border bg-muted/20" data-testid="active-filters-summary">
      <div className="px-4 py-2 flex items-center gap-2">
        <Filter className="w-4.5 h-4.5 text-muted-foreground" />
        <span className="text-xs font-medium text-muted-foreground">Filtros ativos</span>
        <Badge variant="secondary" className="h-5 px-1.5 text-caption font-mono tabular-nums">
          {chips.length}
        </Badge>
        {suspectCount > 0 && activeAsset && (
          <Badge
            variant="outline"
            className="h-5 px-1.5 text-caption gap-1 border-warning/40 text-warning"
            title={`${suspectCount} filtro(s) provavelmente excluem o asset atual`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {suspectCount} suspeito{suspectCount === 1 ? "" : "s"}
          </Badge>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto h-6 px-2 text-caption"
          onClick={onResetAll}
          aria-label="Limpar todos os filtros"
        >
          Limpar tudo
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Recolher painel de filtros" : "Expandir painel de filtros"}
        >
          {open ? <ChevronUp className="w-4.5 h-4.5" /> : <ChevronDown className="w-4.5 h-4.5" />}
        </Button>
      </div>

      {open && (
        <div className="px-4 pb-2 flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <FilterChip
              className="h-6 text-caption"
              key={`${chip.kind}-${chip.label}`}
              active={chip.suspect}
              onClick={chip.onClear}
              title={
                chip.suspect
                  ? "Provavelmente exclui o asset atual — clique para remover"
                  : chip.onClear
                    ? "Clique para remover este filtro"
                    : undefined
              }
            >
              {chip.suspect ? `⚠ ${chip.label}` : chip.label}
            </FilterChip>
          ))}
        </div>
      )}
    </div>
  );
}
