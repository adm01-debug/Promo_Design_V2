import { useState } from "react";
import { plural } from "@/lib/plural";
import { Card } from "@/components/ui/card";
import { ResultsPagination } from "@/components/ResultsPagination";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useConfirm } from "@/components/ConfirmDialog";
import { toast } from "sonner";
import { Trash2, ArchiveRestore } from "lucide-react";
import { useOrganizations } from "@/hooks/use-organization";
import { useDebounce } from "@/hooks/use-debounce";
import { useAssets, MIN_SEARCH_LENGTH, type Asset } from "../hooks/use-assets";
import { AssetCard } from "../components/AssetCard";
import { AssetDetailDrawer } from "../components/AssetDetailDrawer";
import { SearchField } from "@/components/SearchField";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 24;

export default function DamTrashPage() {
  const { currentOrgId, can } = useOrganizations();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const askConfirm = useConfirm();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<Asset | null>(null);
  const debouncedSearch = useDebounce(search, 300);

  const {
    assets,
    total,
    totalPages,
    isLoading,
    isFetching,
    isError,
    refetch,
    restoreMany,
    purgeMany,
  } = useAssets(currentOrgId || "", {
    archivedOnly: true,
    includeArchived: true,
    search: debouncedSearch.trim() || undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  if (!currentOrgId)
    return (
      <div className="p-6 text-center">
        <Card className="p-8">Selecione uma organização</Card>
      </div>
    );

  const canDelete = can(["owner", "admin", "designer"]);
  const allSelected = assets.length > 0 && assets.every((a) => selectedIds.has(a.id));
  const hasSelection = selectedIds.size > 0;

  const toggleAll = () => {
    setSelectedIds(allSelected ? new Set() : new Set(assets.map((a) => a.id)));
  };

  const toggleOne = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleRestoreSelected = async () => {
    try {
      await restoreMany.mutateAsync(Array.from(selectedIds));
      toast.success(plural(selectedIds.size, "arquivo restaurado", "arquivos restaurados"));
      setSelectedIds(new Set());
    } catch {
      toast.error("Falha ao restaurar. Tente novamente.");
    }
  };

  const handlePurgeSelected = async () => {
    const count = selectedIds.size;
    const confirmed = await askConfirm({
      title: "Excluir definitivamente ${plural(count, "arquivo", "arquivos")}?",
      description: "Os arquivos serão removidos do storage. Isso não pode ser desfeito.",
      confirmLabel: "Excluir",
    });
    if (!confirmed) return;

    try {
      const purged = await purgeMany.mutateAsync(Array.from(selectedIds));
      toast.success(`${plural(purged, "arquivo excluídos")} definitivamente`);
      setSelectedIds(new Set());
    } catch {
      toast.error("Falha ao excluir definitivamente. Tente novamente.");
    }
  };

  const searchDetails =
    debouncedSearch.trim().length >= MIN_SEARCH_LENGTH ? debouncedSearch.trim() : undefined;

  return (
    <div className="p-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-title font-semibold flex items-center gap-2">
            <Trash2 className="w-6 h-6" />
            Lixeira de arquivos
          </h1>
          <p className="text-sm text-muted-foreground">
            Assets arquivados aguardando restauração ou exclusão definitiva
          </p>
        </div>
        <Badge variant="secondary" className="whitespace-nowrap">
          {total} {total === 1 ? "arquivo" : "arquivos"}
        </Badge>
      </header>

      <div className="flex-1 min-w-[240px] max-w-md">
        <SearchField
          value={search}
          onValueChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          label="Buscar na lixeira"
          placeholder="Buscar na lixeira..."
          size="sm"
        />
      </div>

      {isLoading && !isFetching ? (
        <div
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
          role="status"
          aria-busy="true"
        >
          <span className="sr-only">Carregando arquivos</span>
          <Skeleton key={i} className="aspect-square rounded-lg" />
          <Skeleton key={i} className="aspect-square rounded-lg" />
          <Skeleton key={i} className="aspect-square rounded-lg" />
          <Skeleton key={i} className="aspect-square rounded-lg" />
          <Skeleton key={i} className="aspect-square rounded-lg" />
          <Skeleton key={i} className="aspect-square rounded-lg" />
          <Skeleton key={i} className="aspect-square rounded-lg" />
          <Skeleton key={i} className="aspect-square rounded-lg" />
        </div>
      ) : isError && assets.length === 0 ? (
        <ErrorState
          size="page"
          title="Não foi possível carregar os arquivos"
          onRetry={() => void refetch()}
        />
      ) : assets.length === 0 ? (
        searchDetails ? (
          <EmptyState
            icon={Trash2}
            title="Nenhum arquivo na lixeira com essa busca"
            actionLabel="Limpar filtros"
            onAction={() => {
              setSearch("");
              setPage(1);
            }}
          />
        ) : (
          <EmptyState icon={Trash2} title="A lixeira está vazia" />
        )
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 min-h-9 text-sm text-muted-foreground">
            <Checkbox
              checked={allSelected}
              onCheckedChange={toggleAll}
              aria-label="Selecionar todos os arquivados da página"
            />
            <span>Selecionar página ({assets.length})</span>
            {hasSelection && (
              <div className="ml-auto flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedIds(new Set())}>
                  Limpar seleção ({selectedIds.size})
                </Button>
                <Button
                  size="sm"
                  disabled={!canDelete || restoreMany.isPending}
                  onClick={handleRestoreSelected}
                >
                  <ArchiveRestore className="w-4 h-4 " />
                  Restaurar selecionados
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={!canDelete || purgeMany.isPending}
                  onClick={handlePurgeSelected}
                >
                  <Trash2 className="w-4 h-4 " />
                  Excluir definitivamente
                </Button>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {assets.map((a) => (
              <div key={a.id} className="relative group">
                {canDelete && (
                  <Checkbox
                    checked={selectedIds.has(a.id)}
                    onCheckedChange={() => toggleOne(a.id)}
                    aria-label={`Selecionar ${a.name}`}
                    className="absolute top-2 left-2 z-base h-5 w-5 bg-background"
                  />
                )}
                <AssetCard
                  asset={a}
                  onClick={() => setDetail(a)}
                  badgeClassName={canDelete ? "left-9" : undefined}
                />
              </div>
            ))}
          </div>
        </>
      )}

      <ResultsPagination
        className="justify-center pt-6"
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        totalPages={totalPages}
        onPageChange={setPage}
        itemNoun="arquivo"
      />

      {detail && (
        <AssetDetailDrawer
          asset={detail}
          onClose={() => setDetail(null)}
          searchQuery={searchDetails}
        />
      )}
    </div>
  );
}
