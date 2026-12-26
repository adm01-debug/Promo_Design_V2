import { useState, useEffect, useDeferredValue } from "react";
import { motion } from "framer-motion";
import { Package, Plus, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useCatalog, CATALOG_PAGE_SIZE, type CatalogProduct } from "@/features/catalog";
import CatalogAnalytics from "@/features/catalog/components/CatalogAnalytics";
import CatalogProductGrid from "@/features/catalog/components/CatalogProductGrid";
import { ProductFormDialog, CategoryDialog } from "@/features/catalog/components/CatalogDialogs";
import { SearchField } from "@/components/SearchField";
import { ResultsPagination } from "@/components/ResultsPagination";
import { PageTitle } from "../../../components/PageHeader";
import PageContainer from "../../../components/PageContainer";
import { useUrlFilters } from "@/hooks/use-url-filters";

const emptyForm = { name: "", sku: "", material: "", colors: "", imageUrl: "", categoryId: "" };

const FILTROS_DO_CATALOGO = { q: "", cat: "all", page: "1" };

const CatalogPage = () => {
  const [filtros, mudarFiltros] = useUrlFilters(FILTROS_DO_CATALOGO);
  const search = filtros.q;
  const catFilter = filtros.cat;
  const page = Math.max(1, Number(filtros.page) || 1);
  // Mudar busca ou filtro volta para a primeira pagina
  const setSearch = (v: string) => mudarFiltros({ q: v, page: "1" });
  const setCatFilter = (v: string) => mudarFiltros({ cat: v, page: "1" });
  const setPage = (p: number) => mudarFiltros({ page: String(p) });

  const irParaPagina = (p: number) => {
    setPage(p);
    window.scrollTo({ top: 0 });
  };
  const deferredSearch = useDeferredValue(search);
  const deferredCatFilter = useDeferredValue(catFilter);

  const {
    products,
    total,
    pageCount,
    categories,
    isLoading,
    isError,
    refetch,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    deleteCategory,
  } = useCatalog({
    search: deferredSearch,
    categoryId: deferredCatFilter,
    page,
  });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");

  // A busca e a categoria ja vem filtradas do banco; nao re-filtra no cliente.
  const filtered = products;

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };
  const openEdit = (p: CatalogProduct) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      sku: p.sku || "",
      material: p.material || "",
      colors: p.colors || "",
      imageUrl: p.imageUrl || "",
      categoryId: p.categoryId || "",
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Nome do produto é obrigatório");
      return;
    }
    try {
      if (editingId) {
        await updateProduct.mutateAsync({
          id: editingId,
          name: form.name.trim(),
          sku: form.sku,
          material: form.material,
          colors: form.colors,
          imageUrl: form.imageUrl,
          categoryId: form.categoryId || undefined,
        });
        toast.success("Produto atualizado!");
      } else {
        await addProduct.mutateAsync({
          name: form.name.trim(),
          sku: form.sku,
          material: form.material,
          colors: form.colors,
          imageUrl: form.imageUrl,
          categoryId: form.categoryId || undefined,
        });
        toast.success("Produto cadastrado!");
      }
      setDialogOpen(false);
    } catch {
      toast.error("Não foi possível salvar o produto. Tente novamente.");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProduct.mutateAsync(id);
      toast.success("Produto excluído");
    } catch {
      toast.error("Não foi possível excluir o produto. Tente novamente.");
    }
  };
  const handleToggleActive = async (p: CatalogProduct) => {
    try {
      await updateProduct.mutateAsync({ ...p, id: p.id, name: p.name, active: !p.active });
      toast.success(p.active ? "Produto desativado" : "Produto ativado");
    } catch {
      toast.error("Não foi possível mudar a situação do produto. Tente novamente.");
    }
  };
  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    try {
      await addCategory.mutateAsync({ name: newCatName.trim(), description: newCatDesc });
      toast.success("Categoria criada!");
      setNewCatName("");
      setNewCatDesc("");
      setCatDialogOpen(false);
    } catch {
      toast.error("Não foi possível criar a categoria. Tente novamente.");
    }
  };
  const handleDeleteCategory = async (id: string) => {
    try {
      await deleteCategory.mutateAsync(id);
      toast.success("Categoria excluída");
    } catch {
      toast.error("Não foi possível excluir a categoria. Tente novamente.");
    }
  };

  return (
    <PageContainer variant="largo">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <PageTitle>
            <Package className="w-6 h-6 text-primary" />
            Catálogo
          </PageTitle>
          <p className="text-sm text-muted-foreground mt-1">
            {isLoading ? (
              "Carregando…"
            ) : isError && products.length === 0 ? (
              "Total indisponível"
            ) : (
              <>
                {total} produto{total !== 1 ? "s" : ""} cadastrado{total !== 1 ? "s" : ""}
                {pageCount > 1 ? ` · página ${page} de ${pageCount}` : ""}
              </>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCatDialogOpen(true)}
            className="gap-2"
          >
            <Tag className="w-4 h-4 shrink-0" />
            Categorias
          </Button>
          <Button size="sm" onClick={openNew} className="gap-2">
            <Plus className="w-4 h-4 shrink-0" />
            Novo Produto
          </Button>
        </div>
      </motion.div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchField
          value={search}
          onValueChange={(v) => setSearch(v)}
          label="Buscar"
          placeholder="Buscar por nome ou SKU..."
          size="sm"
          className="flex-1"
        />
        <Select value={catFilter} onValueChange={setCatFilter}>
          <SelectTrigger className="w-48" aria-label="Filtrar por categoria">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas categorias</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <CatalogProductGrid
        filtered={filtered}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        // Valores adiados: são os do resultado que está na tela.
        search={deferredSearch}
        hasFilter={!!deferredSearch.trim() || deferredCatFilter !== "all"}
        onClearFilters={() => {
          setSearch("");
          setCatFilter("all");
        }}
        onOpenNew={openNew}
        onEdit={openEdit}
        onDelete={handleDelete}
        onToggleActive={handleToggleActive}
      />

      <ResultsPagination
        className="justify-center"
        page={page}
        pageSize={CATALOG_PAGE_SIZE}
        total={total}
        totalPages={pageCount}
        onPageChange={irParaPagina}
        itemNoun="produto"
      />

      <CatalogAnalytics products={products} categories={categories} total={total} />

      <ProductFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingId={editingId}
        form={form}
        setForm={setForm}
        categories={categories}
        onSave={handleSave}
        isSaving={addProduct.isPending || updateProduct.isPending}
      />
      <CategoryDialog
        open={catDialogOpen}
        onOpenChange={setCatDialogOpen}
        categories={categories}
        newCatName={newCatName}
        setNewCatName={setNewCatName}
        newCatDesc={newCatDesc}
        setNewCatDesc={setNewCatDesc}
        onAddCategory={handleAddCategory}
        onDeleteCategory={handleDeleteCategory}
        isAdding={addCategory.isPending}
      />
    </PageContainer>
  );
};

export default CatalogPage;
