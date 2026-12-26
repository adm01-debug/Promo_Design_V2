import { ChevronLeft, ChevronDown, Package } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { getProductImageUrl } from "@/features/mockup";
import type { DbProduct } from "@/features/mockup";
import { SearchField } from "@/components/SearchField";
import { Skeleton } from "@/components/ui/skeleton";

interface MagicUpProductPickerModalProps {
  open: boolean;
  onClose: () => void;
  products: DbProduct[];
  productsLoading: boolean;
  productsError?: boolean;
  onRetryProducts?: () => void;
  productSearch: string;
  setProductSearch: (s: string) => void;
  productPage: number;
  setProductPage: (fn: (p: number) => number) => void;
  totalProducts: number;
  onSelect: (product: DbProduct) => void;
}

const MagicUpProductPickerModal = ({
  open,
  onClose,
  products,
  productsError,
  onRetryProducts,
  productsLoading,
  productSearch,
  setProductSearch,
  productPage,
  setProductPage,
  totalProducts,
  onSelect,
}: MagicUpProductPickerModalProps) => (
  <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
    <DialogContent
      size="lg"
      className="flex max-h-[70vh] flex-col gap-0 overflow-hidden border-border bg-card p-0"
    >
      <div className="flex shrink-0 items-center border-b border-border px-4 py-4">
        <DialogTitle className="text-section font-semibold text-foreground">
          Selecionar produto
        </DialogTitle>
      </div>
      <DialogDescription className="sr-only">
        Escolha o produto que será usado nesta geração.
      </DialogDescription>

      <div className="p-4 border-b border-border shrink-0">
        <SearchField
          value={productSearch}
          onValueChange={(v) => {
            setProductSearch(v);
            setProductPage(() => 0);
          }}
          label="Buscar"
          placeholder="Buscar por nome ou SKU..."
          autoFocus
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
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-lg" />
            ))}
          </div>
        ) : productsError ? (
          <ErrorState title="Não foi possível carregar os produtos" onRetry={onRetryProducts} />
        ) : products.length === 0 ? (
          <EmptyState
            size="compact"
            icon={Package}
            title={
              productSearch
                ? "Nenhum produto com esse nome ou SKU."
                : "Nenhum produto com imagem no catálogo."
            }
          />
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {products.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => onSelect(product)}
                aria-label={`Selecionar ${product.name}`}
                className="flex flex-col rounded-lg border border-border hover:border-primary/40 overflow-hidden text-left transition-[color,background-color,border-color,box-shadow,transform,opacity] hover:shadow-elevated"
              >
                <div className="aspect-square bg-surface-2 flex items-center justify-center p-2">
                  <img
                    src={getProductImageUrl(product)}
                    alt={product.name}
                    className="w-full h-full object-contain"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/placeholder.svg";
                    }}
                  />
                </div>
                <div className="p-2">
                  <h3 className="text-caption font-semibold text-foreground line-clamp-2">
                    {product.name}
                  </h3>
                  <p
                    className="text-caption text-muted-foreground line-clamp-2"
                    title={product.sku}
                  >
                    {product.sku}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {totalProducts > 12 && (
        <div className="p-3 border-t border-border flex items-center justify-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            disabled={productPage === 0}
            onClick={() => setProductPage((p) => p - 1)}
            className="text-xs"
            aria-label="Ir para página anterior"
            title="Ir para página anterior"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
          </Button>
          <span className="text-xs text-muted-foreground ">
            {productPage + 1} / {Math.ceil(totalProducts / 12)}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={productPage >= Math.ceil(totalProducts / 12) - 1}
            onClick={() => setProductPage((p) => p + 1)}
            className="text-xs"
            aria-label="Ir para próxima página"
            title="Ir para próxima página"
          >
            <ChevronDown className="w-4 h-4 rotate-[-90deg]" />
          </Button>
        </div>
      )}
    </DialogContent>
  </Dialog>
);

export default MagicUpProductPickerModal;
