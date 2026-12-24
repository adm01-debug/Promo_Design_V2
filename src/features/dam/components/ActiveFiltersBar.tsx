import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AssetType } from "../hooks/use-assets";

const TYPE_LABELS: Record<AssetType, string> = {
  logo: "Logo",
  art: "Arte",
  photo: "Foto",
  mockup: "Mockup",
  document: "Documento",
  other: "Outro",
};

interface ActiveFiltersBarProps {
  search?: string;
  onClearSearch?: () => void;
  assetTypes: AssetType[];
  onRemoveType: (t: AssetType) => void;
  clientId: string | "all" | "none";
  clientLabel?: string;
  onClearClient: () => void;
  tags: string[];
  tagsMode: "all" | "any";
  onRemoveTag: (t: string) => void;
  includeArchived: boolean;
  onClearArchived: () => void;
  sizeLabel?: string;
  onClearSize?: () => void;
  updatedLabel?: string;
  onClearUpdated?: () => void;
  onClearAll: () => void;
}

export function ActiveFiltersBar({
  search,
  onClearSearch,
  assetTypes,
  onRemoveType,
  clientId,
  clientLabel,
  onClearClient,
  tags,
  tagsMode,
  onRemoveTag,
  includeArchived,
  onClearArchived,
  sizeLabel,
  onClearSize,
  updatedLabel,
  onClearUpdated,
  onClearAll,
}: ActiveFiltersBarProps) {
  const hasAny =
    !!search ||
    assetTypes.length > 0 ||
    clientId !== "all" ||
    tags.length > 0 ||
    includeArchived ||
    !!sizeLabel ||
    !!updatedLabel;

  if (!hasAny) return null;

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs text-muted-foreground">Filtros ativos:</span>

      {search && (
        <FilterChip
          onRemove={onClearSearch}
          removeLabel={`Remover filtro de busca ${search}`}
        >{`Busca: ${search}`}</FilterChip>
      )}

      {assetTypes.map((t) => (
        <FilterChip
          onRemove={() => onRemoveType(t)}
          removeLabel={`Remover filtro de tipo ${TYPE_LABELS[t]}`}
        >{`Tipo: ${TYPE_LABELS[t]}`}</FilterChip>
      ))}

      {clientId !== "all" && (
        <FilterChip
          onRemove={onClearClient}
          removeLabel={"Remover filtro de cliente"}
        >{`Cliente: ${clientId === "none" ? "Sem cliente" : (clientLabel ?? "—")}`}</FilterChip>
      )}

      {tags.length > 0 && (
        <FilterChip
          onRemove={() => tags.forEach((t) => onRemoveTag(t))}
          removeLabel={"Remover todas as tags"}
        >{`Tags: ${tags.join(", ")} (${tagsMode === "all" ? "Todas" : "Qualquer"})`}</FilterChip>
      )}

      {includeArchived && (
        <FilterChip onRemove={onClearArchived} removeLabel={"Ocultar arquivados"}>
          {"Arquivados incluídos"}
        </FilterChip>
      )}

      {sizeLabel && (
        <FilterChip
          onRemove={onClearSize}
          removeLabel={`Remover filtro de tamanho ${sizeLabel}`}
        >{`Tamanho: ${sizeLabel}`}</FilterChip>
      )}

      {updatedLabel && (
        <FilterChip
          onRemove={onClearUpdated}
          removeLabel={`Remover filtro de data ${updatedLabel}`}
        >{`Modificado: ${updatedLabel}`}</FilterChip>
      )}

      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={onClearAll}>
        Limpar tudo
      </Button>
    </div>
  );
}
