import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Package, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useProducts } from "@/features/mockup/hooks/use-products";
import { SearchField } from "@/components/SearchField";
import { ResultsPagination } from "@/components/ResultsPagination";

interface ProductPickerProps {
  value: { name: string; sku: string; material: string; colors: string };
  onChange: (product: { name: string; sku: string; material: string; colors: string }) => void;
}

const PAGE_SIZE = 20;

/**
 * Seletor de produto da OS ligado ao catalogo REAL (Promo Gifts V4).
 *
 * Antes ele lia `catalog_products` — a tabela local de demonstracao, com 36 brinquedos
 * ficticios — e o operador escolhia produto inexistente para a ordem de servico.
 * `material` e `colors` nao existem na origem do catalogo: continuam preenchidos a mao.
 */
const ProductPicker = ({ value, onChange }: ProductPickerProps) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const { data, isLoading, isError, refetch } = useProducts({
    search: search.trim(),
    page,
    pageSize: PAGE_SIZE,
  });
  const products = data?.products ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleSelect = (p: { name: string; sku: string | null }) => {
    onChange({
      name: p.name,
      sku: p.sku || "",
      // Material e cor nao vem do catalogo: preserva o que a OS ja tinha.
      material: value.material,
      colors: value.colors,
    });
    setOpen(false);
    setSearch("");
    setPage(0);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) {
          setSearch("");
          setPage(0);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="gap-2 text-xs">
          <Package className="w-4.5 h-4.5" />
          {value.name ? "Trocar produto" : "Buscar no catálogo"}
        </Button>
      </DialogTrigger>
      <DialogContent size="sm" className="flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            Selecionar Produto do Catálogo
          </DialogTitle>
        </DialogHeader>

        <SearchField
          value={search}
          onValueChange={(v) => {
            setSearch(v);
            setPage(0);
          }}
          label="Buscar"
          placeholder="Buscar por nome ou SKU..."
          autoFocus
        />

        <div className="flex-1 overflow-y-auto min-h-0 space-y-1 pr-1">
          {isLoading ? (
            <div className="space-y-1" role="status" aria-busy="true">
              <span className="sr-only">Carregando</span>
              <Skeleton key={i} className="h-12 rounded-md" />
              <Skeleton key={i} className="h-12 rounded-md" />
              <Skeleton key={i} className="h-12 rounded-md" />
              <Skeleton key={i} className="h-12 rounded-md" />
              <Skeleton key={i} className="h-12 rounded-md" />
              <Skeleton key={i} className="h-12 rounded-md" />
            </div>
          ) : isError ? (
            <ErrorState
              title="Não foi possível carregar os produtos"
              onRetry={() => void refetch()}
            />
          ) : products.length === 0 ? (
            <EmptyState
              size="compact"
              icon={Package}
              title={search ? "Nenhum produto encontrado" : "Nenhum produto no catálogo"}
              description={
                search ? "Tente outro nome ou SKU." : "Digite o nome do produto manualmente."
              }
            />
          ) : (
            <AnimatePresence>
              {products.map((p) => {
                const selected = value.name === p.name && value.sku === (p.sku || "");
                return (
                  <motion.button
                    key={p.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    type="button"
                    onClick={() => handleSelect(p)}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${
                      selected
                        ? "bg-primary/10 border border-primary/30"
                        : "hover:bg-accent border border-transparent"
                    }`}
                  >
                    {p.primary_image_url ? (
                      <img
                        src={p.primary_image_url}
                        alt={p.name}
                        loading="lazy"
                        className="w-10 h-10 rounded-md object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center shrink-0">
                        <Package className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      {p.sku && (
                        <span className="text-caption text-muted-foreground font-mono">
                          {p.sku}
                        </span>
                      )}
                    </div>
                    {selected && <Check className="w-4 h-4 text-primary shrink-0" />}
                  </motion.button>
                );
              })}
            </AnimatePresence>
          )}
        </div>

        <ResultsPagination
          className="justify-center border-t border-border pt-2 shrink-0"
          page={page + 1}
          pageSize={PAGE_SIZE}
          total={total}
          totalPages={pageCount}
          onPageChange={(p) => setPage(p - 1)}
          itemNoun="produto"
        />
      </DialogContent>
    </Dialog>
  );
};

export default ProductPicker;
