import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";

export interface CatalogProduct {
  id: string;
  name: string;
  sku: string | null;
  material: string | null;
  colors: string | null;
  imageUrl: string | null;
  categoryId: string | null;
  categoryName?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
}

function rowToProduct(
  row: Tables<"catalog_products">,
  categories?: ProductCategory[],
): CatalogProduct {
  const cat = categories?.find((c) => c.id === row.category_id);
  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    material: row.material,
    colors: row.colors,
    imageUrl: row.image_url,
    categoryId: row.category_id,
    categoryName: cat?.name,
    active: row.active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToCategory(row: Tables<"product_categories">): ProductCategory {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdAt: row.created_at,
  };
}

export const CATALOG_PAGE_SIZE = 24;

export interface CatalogQueryParams {
  /** Busca case-insensitive por nome ou SKU (feita no banco). */
  search?: string;
  /** `"all"` ou o id da categoria. */
  categoryId?: string;
  page?: number;
  pageSize?: number;
}

export interface CatalogPageResult {
  products: CatalogProduct[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

/** Escapa `%`, `_` e `,` para uso dentro de um filtro `or(...)` do PostgREST. */
function escapeLike(term: string): string {
  return term.replace(/[\\%_,]/g, (c) => `\\${c}`);
}

export function useCatalog(params: CatalogQueryParams = {}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, params.pageSize ?? CATALOG_PAGE_SIZE);
  const search = params.search?.trim() ?? "";
  const categoryId = params.categoryId && params.categoryId !== "all" ? params.categoryId : null;

  const categoriesQuery = useQuery({
    queryKey: ["catalog-categories", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("product_categories").select("*").order("name");
      if (error) throw error;
      return (data ?? []).map(rowToCategory);
    },
    enabled: !!user,
  });

  const productsQuery = useQuery({
    queryKey: ["catalog-products", user?.id, { search, categoryId, page, pageSize }],
    queryFn: async (): Promise<CatalogPageResult> => {
      const from = (page - 1) * pageSize;
      let query = supabase
        .from("catalog_products")
        .select("*", { count: "exact" })
        .order("name")
        .range(from, from + pageSize - 1);
      if (categoryId) query = query.eq("category_id", categoryId);
      if (search) {
        const term = escapeLike(search);
        query = query.or(`name.ilike.%${term}%,sku.ilike.%${term}%`);
      }
      const { data, error, count } = await query;
      if (error) throw error;
      const total = count ?? data?.length ?? 0;
      return {
        products: (data ?? []).map((r) => rowToProduct(r, categoriesQuery.data)),
        total,
        page,
        pageSize,
        pageCount: Math.max(1, Math.ceil(total / pageSize)),
      };
    },
    enabled: !!user && categoriesQuery.isSuccess,
    // Sem isso, trocar de pagina limparia a lista e o grid piscaria vazio.
    placeholderData: (prev) => prev,
  });

  // --- Mutations ---
  const addProduct = useMutation({
    mutationFn: async (p: {
      name: string;
      sku?: string;
      material?: string;
      colors?: string;
      imageUrl?: string;
      categoryId?: string;
    }) => {
      if (!user) throw new Error("Sessao ausente");
      const { error } = await supabase.from("catalog_products").insert({
        user_id: user.id,
        name: p.name,
        sku: p.sku || null,
        material: p.material || null,
        colors: p.colors || null,
        image_url: p.imageUrl || null,
        category_id: p.categoryId || null,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["catalog-products"] }),
  });

  const updateProduct = useMutation({
    mutationFn: async (p: {
      id: string;
      name: string;
      sku?: string | null;
      material?: string | null;
      colors?: string | null;
      imageUrl?: string | null;
      categoryId?: string | null;
      active?: boolean;
    }) => {
      // `active` so vai no update quando a acao e de ativar/desativar; senao
      // editar o nome reativava em silencio um produto desativado.
      const patch: TablesUpdate<"catalog_products"> = {
        name: p.name,
        sku: p.sku || null,
        material: p.material || null,
        colors: p.colors || null,
        image_url: p.imageUrl || null,
        category_id: p.categoryId || null,
      };
      if (typeof p.active === "boolean") patch.active = p.active;
      const { error } = await supabase.from("catalog_products").update(patch).eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["catalog-products"] }),
  });

  const deleteProduct = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("catalog_products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["catalog-products"] }),
  });

  const addCategory = useMutation({
    mutationFn: async (c: { name: string; description?: string }) => {
      if (!user) throw new Error("Sessao ausente");
      const { error } = await supabase.from("product_categories").insert({
        user_id: user.id,
        name: c.name,
        description: c.description || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["catalog-categories"] });
      qc.invalidateQueries({ queryKey: ["catalog-products"] });
    },
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("product_categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["catalog-categories"] });
      qc.invalidateQueries({ queryKey: ["catalog-products"] });
    },
  });

  const result = productsQuery.data;

  return {
    products: result?.products ?? [],
    total: result?.total ?? 0,
    page: result?.page ?? page,
    pageSize: result?.pageSize ?? pageSize,
    pageCount: result?.pageCount ?? 1,
    categories: categoriesQuery.data ?? [],
    isLoading:
      productsQuery.isLoading ||
      categoriesQuery.isLoading ||
      // Lista vazia do filtro anterior não responde pelo filtro novo.
      (productsQuery.isPlaceholderData && !result?.products.length),
    isFetching: productsQuery.isFetching,
    // Os produtos só são buscados depois das categorias: se elas falham, a lista também falhou.
    isError: productsQuery.isError || categoriesQuery.isError,
    refetch: () => (categoriesQuery.isError ? categoriesQuery.refetch() : productsQuery.refetch()),
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    deleteCategory,
  };
}
