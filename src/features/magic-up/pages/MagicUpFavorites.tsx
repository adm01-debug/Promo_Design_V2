import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Eye, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import ErrorState from "@/components/ErrorState";
import { format } from "date-fns";
import { useMagicUpHistory, type MagicUpHistoryItem } from "@/features/magic-up";
import MagicUpHistoryDetail from "@/features/magic-up/components/MagicUpHistoryDetail";
import DownloadMenu from "@/features/magic-up/components/DownloadMenu";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { SearchField } from "@/components/SearchField";

const MagicUpFavorites = () => {
  const { items, isLoading, isError, refetch, toggleFavorite, deleteItem } = useMagicUpHistory();
  const [search, setSearch] = useState("");
  const [selectedItem, setSelectedItem] = useState<MagicUpHistoryItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (!item.favorite) return false;
      if (!q) return true;
      return (
        item.prompt.toLowerCase().includes(q) ||
        item.productName?.toLowerCase().includes(q) ||
        item.productSku?.toLowerCase().includes(q)
      );
    });
  }, [items, search]);

  const favCount = items.filter((i) => i.favorite).length;

  const [confirmDelete, setConfirmDelete] = useState<MagicUpHistoryItem | null>(null);
  const handleDelete = (id: string) => {
    const alvo = items.find((i) => i.id === id) ?? null;
    setConfirmDelete(alvo);
  };
  const confirmarExclusao = () => {
    const alvo = confirmDelete;
    setConfirmDelete(null);
    if (!alvo) return;
    deleteItem(alvo.id);
    if (selectedItem?.id === alvo.id) setSelectedItem(null);
  };

  return (
    <>
      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(aberto) => {
          if (!aberto) setConfirmDelete(null);
        }}
        title={
          confirmDelete
            ? `Excluir a imagem de ${confirmDelete.productName ?? "sem produto"}?`
            : "Excluir esta imagem?"
        }
        description={
          confirmDelete
            ? `${confirmDelete.productName ?? "Sem produto"}, gerada em ${format(new Date(confirmDelete.createdAt), "dd/MM/yyyy")}. Não dá para desfazer.`
            : ""
        }
        confirmLabel="Excluir"
        variant="destructive"
        onConfirm={confirmarExclusao}
      />
      <div className="h-[calc(100dvh-var(--app-topbar))] flex flex-col">
        <div className="h-12 bg-surface-1 border-b border-border flex items-center justify-between px-4 md:px-6 shrink-0">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-primary fill-current" />
            <h1 className="text-title-sm font-display font-semibold text-foreground">
              Favoritos Magic Up
            </h1>
            <span className="text-muted-foreground bg-surface-2 px-2 .5 rounded">
              {filtered.length} de {favCount}
            </span>
          </div>
          {search && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs gap-1 text-muted-foreground"
              onClick={() => setSearch("")}
            >
              <X className="w-4 h-4 shrink-0" /> Limpar busca
            </Button>
          )}
        </div>

        <div className="p-4 border-b border-border shrink-0">
          <SearchField
            value={search}
            onValueChange={(v) => setSearch(v)}
            label="Buscar"
            placeholder="Buscar nos favoritos..."
            className="max-w-md"
          />
        </div>

        <div className="flex flex-1 flex overflow-hidden">
          <div className="flex-1 min-w-0 overflow-auto p-4">
            {isError ? (
              <ErrorState
                size="page"
                title="Não foi possível carregar os favoritos"
                onRetry={() => void refetch()}
              />
            ) : isLoading && items.length === 0 ? (
              <div
                className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                role="status"
                aria-busy="true"
              >
                <span className="sr-only">Carregando</span>
                <Skeleton key={i} className="aspect-square rounded-lg" />
                <Skeleton key={i} className="aspect-square rounded-lg" />
                <Skeleton key={i} className="aspect-square rounded-lg" />
                <Skeleton key={i} className="aspect-square rounded-lg" />
                <Skeleton key={i} className="aspect-square rounded-lg" />
                <Skeleton key={i} className="aspect-square rounded-lg" />
                <Skeleton key={i} className="aspect-square rounded-lg" />
                <Skeleton key={i} className="aspect-square rounded-lg" />
              </div>
            ) : filtered.length === 0 ? (
              favCount === 0 ? (
                <EmptyState
                  icon={Heart}
                  title="Nenhum favorito ainda"
                  description="Toque no coração de uma imagem no histórico para salvá-la aqui."
                  actionLabel="Ver histórico"
                  actionPath="/magicup/history"
                />
              ) : (
                <EmptyState
                  icon={Heart}
                  title="Nenhum favorito com essa busca"
                  actionLabel="Limpar filtros"
                  onAction={() => setSearch("")}
                />
              )
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filtered.map((item, i) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="rounded-xl border overflow-hidden group relative transition-[color,background-color,border-color,box-shadow,transform,opacity] bg-card hover:border-primary/40"
                    role="button"
                    tabIndex={0}
                    aria-label={`Ver detalhes da imagem ${item.productName ?? item.style ?? ""}`.trim()}
                    onClick={() => setSelectedItem(item)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedItem(item);
                      }
                    }}
                  >
                    <div className="aspect-square bg-surface-2 relative flex items-center justify-center">
                      <img src={item.imageUrl} alt="" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-black/40 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:bg-black/10 [@media(hover:none)]:opacity-100">
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-white p-0"
                          aria-label="Ver detalhes"
                          onClick={() => setSelectedItem(item)}
                        >
                          <Eye className="w-4 h-4 shrink-0" />
                        </Button>
                        <span>
                          <DownloadMenu imageUrl={item.imageUrl} fileName={`magicup-${item.id}`} />
                        </span>
                        <Button
                          aria-label="Remover dos favoritos"
                          title="Remover dos favoritos"
                          variant="ghost"
                          size="xs"
                          className="p-0 text-accent"
                          onClick={() => toggleFavorite(item.id)}
                        >
                          <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
                        </Button>
                        <Button
                          aria-label="Excluir imagem"
                          title="Excluir imagem"
                          variant="ghost"
                          size="xs"
                          className="text-white p-0 hover:text-destructive"
                          onClick={() => handleDelete(item.id)}
                        >
                          <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </Button>
                      </div>
                      <div className="pointer-events-none absolute top-2 left-2 z-10 flex gap-1">
                        {item.style && (
                          <span className="inline-flex items-center gap-1 rounded-sm bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground">
                            {item.style}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="p-3">
                      {item.productName && (
                        <p
                          className="text-caption text-primary mb-1 line-clamp-2"
                          title={item.productName}
                        >
                          {item.productName}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground line-clamp-2">{item.prompt}</p>
                      <p className="text-caption text-muted-foreground mt-2 ">
                        {format(new Date(item.createdAt), "dd/MM/yyyy HH:mm")}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          <AnimatePresence>
            {selectedItem && (
              <MagicUpHistoryDetail
                item={selectedItem}
                onClose={() => setSelectedItem(null)}
                onToggleFavorite={toggleFavorite}
                onDelete={handleDelete}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
};

export default MagicUpFavorites;
