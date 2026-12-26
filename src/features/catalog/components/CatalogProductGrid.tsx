import { motion, AnimatePresence } from "framer-motion";
import { Package, Palette, Trash2, Edit3, ToggleLeft, ToggleRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { CatalogProduct } from "@/features/catalog";
import ProgressiveImage from "@/components/ProgressiveImage";
import { Skeleton } from "@/components/ui/skeleton";

interface CatalogProductGridProps {
  filtered: CatalogProduct[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  search: string;
  hasFilter: boolean;
  onClearFilters: () => void;
  onOpenNew: () => void;
  onEdit: (p: CatalogProduct) => void;
  onDelete: (id: string) => void;
  onToggleActive: (p: CatalogProduct) => void;
}

const CatalogProductGrid = ({
  filtered,
  isLoading,
  isError,
  onRetry,
  search,
  hasFilter,
  onClearFilters,
  onOpenNew,
  onEdit,
  onDelete,
  onToggleActive,
}: CatalogProductGridProps) => {
  if (isLoading) {
    return (
      <div
        className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4"
        role="status"
        aria-busy="true"
      >
        <span className="sr-only">Carregando</span>
        {Array.from({ length: 9 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-lg" />
        ))}
      </div>
    );
  }

  if (isError && filtered.length === 0) {
    return <ErrorState title="Não foi possível carregar os produtos" onRetry={onRetry} />;
  }

  if (filtered.length === 0) {
    const term = search.trim();
    return hasFilter ? (
      <EmptyState
        icon={Package}
        title={term ? `Nenhum produto encontrado para “${term}”` : "Nenhum produto encontrado"}
        actionLabel="Limpar filtros"
        onAction={onClearFilters}
      />
    ) : (
      <EmptyState
        icon={Package}
        title="Nenhum produto cadastrado"
        description="Cadastre o primeiro produto para começar seu catálogo."
        actionLabel="Novo produto"
        onAction={onOpenNew}
      />
    );
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
      <AnimatePresence>
        {filtered.map((p) => (
          <motion.div
            key={p.id}
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={`group relative rounded-xl border p-4 transition-shadow hover:shadow-elevated ${!p.active ? "opacity-60" : ""}`}
          >
            <div className="flex items-start gap-3">
              {p.imageUrl ? (
                <ProgressiveImage
                  src={p.imageUrl}
                  alt={p.name}
                  wrapperClassName="w-20 h-20 rounded-lg shrink-0"
                  className="w-20 h-20 object-cover shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-lg bg-muted flex items-center justify-center shrink-0">
                  <Package className="w-6 h-6 text-muted-foreground" />
                </div>
              )}
              <div className="flex flex-1 items-start justify-between gap-2 min-w-0">
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold text-section truncate" title={p.name}>
                    {p.name}
                  </h2>
                  {p.sku && (
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">{p.sku}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-1 mt-2">
                    {p.categoryName && (
                      <Badge variant="secondary" className="px-2 ">
                        {p.categoryName}
                      </Badge>
                    )}
                    {!p.active && (
                      <Badge
                        variant="outline"
                        className="px-2 text-destructive border-destructive/30"
                      >
                        Inativo
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onToggleActive(p)}
                    title={p.active ? "Desativar" : "Ativar"}
                    aria-label={`${p.active ? "Desativar" : "Ativar"} ${p.name}`}
                  >
                    {p.active ? (
                      <ToggleRight className="w-4 h-4 text-primary" />
                    ) : (
                      <ToggleLeft className="w-4 h-4 text-muted-foreground" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Editar ${p.name}`}
                    onClick={() => onEdit(p)}
                  >
                    <Edit3 className="w-4.5 h-4.5" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Excluir ${p.name}`}
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Excluir o produto "{p.name}"?</AlertDialogTitle>
                        <AlertDialogDescription>
                          "{p.name}" será removido permanentemente do catálogo.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={() => onDelete(p.id)}>
                          variant="destructive" Excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </div>
            {(p.material || p.colors) && (
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {p.material && (
                  <span className="inline-flex items-center gap-1">
                    <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {p.material}
                  </span>
                )}
                {p.colors && (
                  <span className="inline-flex items-center gap-1">
                    <Palette className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {p.colors}
                  </span>
                )}
              </div>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default CatalogProductGrid;
