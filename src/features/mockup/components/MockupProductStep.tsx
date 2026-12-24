import { motion } from "framer-motion";
import { Search, Loader2, Package, ChevronLeft, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import EmptyState from "@/components/EmptyState";
import { getProductImageUrl } from "@/features/mockup";
import type { DbProduct } from "@/features/mockup";
import { SearchField } from "@/components/SearchField";

interface MockupProductStepProps {
  search: string;
  setSearch: (s: string) => void;
  page: number;
  setPage: (fn: (p: number) => number) => void;
  products: DbProduct[];
  totalPages: number;
  productsLoading: boolean;
  selectedProductId: string | null;
  onSelect: (product: DbProduct) => void;
}

const MockupProductStep = ({
  search,
  setSearch,
  page,
  setPage,
  products,
  totalPages,
  productsLoading,
  selectedProductId,
  onSelect,
}: MockupProductStepProps) => (
  <motion.div
    key="product"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="flex-1 flex flex-col overflow-hidden"
  >
    <div className="p-4 border-b border-border shrink-0">
      <SearchField
        value={search}
        onValueChange={(v) => {
          setSearch(v);
          setPage(() => 0);
        }}
        label="Buscar"
        placeholder="Buscar produto por nome ou SKU... (6.100+ produtos)"
      />
    </div>
    <div className="flex-1 overflow-auto p-4">
      {productsLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
          <span className="ml-2 text-sm text-muted-foreground">Carregando produtos...</span>
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          size="compact"
          icon={Package}
          title="Nenhum produto encontrado"
          description={
            search
              ? "Tente outro nome ou SKU."
              : "O catálogo de produtos está indisponível agora. Tente novamente em instantes."
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
            {products.map((product) => (
              <button
                key={product.id}
                onClick={() => onSelect(product)}
                className={`group rounded-lg border transition-[color,background-color,border-color,box-shadow,transform,opacity] overflow-hidden text-left ${
                  selectedProductId === product.id
                    ? "border-primary ring-2 ring-primary/20"
                    : "border-border hover:border-primary/40"
                }`}
              >
                <div className="aspect-square bg-muted flex items-center justify-center p-2 relative">
                  <img
                    src={getProductImageUrl(product)}
                    alt={product.name}
                    className="w-full h-full object-contain"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/placeholder.svg";
                    }}
                  />
                  {product.allows_personalization && (
                    <span className="absolute top-1 right-1 text-xs bg-background/90 text-foreground border border-border px-2 py-0.5 rounded-md font-medium">
                      Personalizável
                    </span>
                  )}
                </div>
                <div className="p-2 bg-card">
                  <h3
                    className="text-sm font-semibold text-foreground line-clamp-2 min-h-10"
                    title={product.name}
                  >
                    {product.name}
                  </h3>
                  <p className="text-caption text-muted-foreground truncate" title={product.sku}>
                    {product.sku}
                  </p>
                </div>
              </button>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-4 pt-4 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
                className="text-xs"
              >
                <ChevronLeft className="w-3 h-3" /> Anterior
              </Button>
              <span className="text-xs text-muted-foreground font-mono">
                {page + 1} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
                className="text-xs"
              >
                Próximo <ChevronDown className="w-3 h-3 rotate-[-90deg]" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  </motion.div>
);

export default MockupProductStep;
