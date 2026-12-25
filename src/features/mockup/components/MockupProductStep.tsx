import { motion } from "framer-motion";
import { Package } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { getProductImageUrl } from "@/features/mockup";
import type { DbProduct } from "@/features/mockup";
import { SearchField } from "@/components/SearchField";
import { ResultsPagination } from "@/components/ResultsPagination";
import { Skeleton } from "@/components/ui/skeleton";

interface MockupProductStepProps {
  search: string;
  setSearch: (s: string) => void;
  page: number;
  setPage: (fn: (p: number) => number) => void;
  products: DbProduct[];
  totalPages: number;
  total: number;
  pageSize: number;
  productsLoading: boolean;
  productsError?: boolean;
  onRetry?: () => void;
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
  total,
  pageSize,
  productsLoading,
  productsError,
  onRetry,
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
        <div
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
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
      ) : productsError ? (
        <ErrorState title="Não foi possível carregar os produtos" onRetry={onRetry} />
      ) : products.length === 0 ? (
        <EmptyState
          size="compact"
          icon={Package}
          title={search ? "Nenhum produto encontrado" : "Nenhum produto no catálogo"}
          description={search ? "Tente outro nome ou SKU." : undefined}
          actionLabel={search ? "Limpar filtros" : undefined}
          onAction={search ? () => setSearch("") : undefined}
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
          <ResultsPagination
            className="justify-center mt-4 pt-4 border-t border-border"
            page={page + 1}
            pageSize={pageSize}
            total={total}
            totalPages={totalPages}
            onPageChange={(p) => setPage(() => p - 1)}
            itemNoun="produto"
          />
        </>
      )}
    </div>
  </motion.div>
);

export default MockupProductStep;
