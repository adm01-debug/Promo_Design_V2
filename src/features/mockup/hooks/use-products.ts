import { useQuery } from "@tanstack/react-query";
import { externalSupabase } from "@/lib/external-supabase";
import type {
  ExternalPublicProductRow,
  ExternalVariantListing,
  Json,
} from "@/lib/external-supabase-types";
import type { ExternalProductTechniqueRow } from "@/lib/external-supabase-types";
import { supabase } from "@/integrations/supabase/client";
import type {
  DbProduct,
  DbProductImage,
  DbPrintAreaTechnique,
  DbCategory,
  DbProductVariant,
} from "../lib/db-types";
import { plural } from "@/lib/plural";

/**
 * `catalog_products` guarda só produtos de demonstração (dezenas de linhas, quase nenhuma
 * com imagem). Ligar isso traz de volta a vitrine falsa; deixar desligado faz a tela mostrar
 * estado vazio honesto quando o catálogo real (externo) está fora do ar.
 */
const CATALOG_PLACEHOLDER_ENABLED = false;

/** Colunas lidas de `product_variants` — a tabela com mais dados do catálogo externo. */
const VARIANT_COLUMNS =
  "id,product_id,sku,name,color_name,color_hex,size_code,stock_quantity,images,selected_thumbnail";

/**
 * Colunas de `v_products_public`. O GRANT é por coluna: `select("*")` devolve 42501
 * ("permission denied for view") e coluna fora da lista devolve 400 — a view tem
 * centenas de colunas e só estas estão liberadas para a chave anônima.
 */
const PUBLIC_PRODUCT_COLUMNS =
  "id,name,description,short_description,slug,category_id,brand,primary_image_url,primary_image_fallback_url,set_image_url,og_image_url,images";

/** `attributes` é `jsonb` na origem: o formato só é conhecido em runtime. */
function toAttributesJson(value: Json): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/**
 * Converte as variações de um mesmo produto no formato `DbProduct` esperado pela UI.
 * Nome, SKU, cores, galeria e estoque são agregados das variações; os campos que só
 * existem na tabela `products` (bloqueada) ficam neutros em vez de derrubar a listagem.
 */
function variantGroupToProduct(productId: string, group: ExternalVariantListing[]): DbProduct {
  const images: string[] = [];
  const colors: string[] = [];
  let stock = 0;
  let name = "";
  let sku = "";

  for (const row of group) {
    const rowImages = row.images ?? [];
    for (const url of [row.selected_thumbnail, ...rowImages]) {
      if (url && !images.includes(url)) images.push(url);
    }
    const color = row.color_name || null;
    if (color && !colors.includes(color)) colors.push(color);
    stock += row.stock_quantity || 0;
    if (!name && row.name) name = row.name;
    if (!sku && row.sku) sku = row.sku;
  }

  const primary = images[0] || null;
  return {
    id: productId,
    name,
    description: null,
    short_description: colors[0] ? `Disponível em ${plural(colors.length, "cor", "cores")}` : null,
    sku,
    category_id: null,
    supplier_id: null,
    primary_image_url: primary,
    images,
    image_url: primary,
    allows_personalization: true,
    personalization_areas: [],
    engraving_type: null,
    colors,
    materials: [],
    dimensions: null,
    weight_g: null,
    length_cm: null,
    width_cm: null,
    height_cm: null,
    diameter_cm: null,
    shape_type: null,
    is_active: true,
    stock_quantity: stock,
    brand: null,
    slug: sku.toLowerCase().replace(/\s+/g, "-"),
    is_kit: false,
    is_textil: false,
    has_colors: colors.length > 0,
    min_quantity: null,
    supply_mode: null,
  };
}

/**
 * Uma linha de `v_products_public` no formato da UI, com o mesmo `DbProduct` que a
 * agregação de variações produz. Complementa (não substitui) as variações: o nome
 * oficial do produto e a foto principal só existem aqui.
 */
function publicProductRowToProduct(row: ExternalPublicProductRow): DbProduct {
  const images: string[] = [];
  for (const url of [
    row.primary_image_url,
    row.primary_image_fallback_url,
    row.set_image_url,
    row.og_image_url,
    ...(row.images ?? []),
  ]) {
    if (url && !images.includes(url)) images.push(url);
  }
  const primary = images[0] || null;
  const slug = row.slug || row.name.toLowerCase().replace(/\s+/g, "-");

  return {
    id: row.id,
    name: row.name,
    description: row.description,
    short_description: row.short_description,
    sku: slug,
    category_id: row.category_id,
    supplier_id: null,
    primary_image_url: primary,
    images,
    image_url: primary,
    allows_personalization: true,
    personalization_areas: [],
    engraving_type: null,
    colors: [],
    materials: [],
    dimensions: null,
    weight_g: null,
    length_cm: null,
    width_cm: null,
    height_cm: null,
    diameter_cm: null,
    shape_type: null,
    is_active: true,
    stock_quantity: 0,
    brand: row.brand,
    slug,
    is_kit: false,
    is_textil: false,
    has_colors: false,
    min_quantity: null,
    supply_mode: null,
  };
}

/**
 * Preenche cada produto com o nome/foto oficial da origem. Só o que está neutro é
 * trocado: as variações continuam mandando em cores, estoque e galeria.
 */
function mergePublicProducts(products: DbProduct[], rows: ExternalPublicProductRow[]): DbProduct[] {
  if (rows.length === 0) return products;
  const byId = new Map(rows.map((row) => [row.id, row]));
  return products.map((product) => {
    const row = byId.get(product.id);
    if (!row) return product;
    const official = publicProductRowToProduct(row);
    if (!official.name && !official.primary_image_url) return product;
    return {
      ...product,
      name: product.name || official.name,
      description: product.description ?? official.description,
      short_description: product.short_description ?? official.short_description,
      category_id: product.category_id ?? official.category_id,
      brand: product.brand ?? official.brand,
      primary_image_url: product.primary_image_url ?? official.primary_image_url,
      image_url: product.image_url ?? official.image_url,
      images: product.images.length > 0 ? product.images : official.images,
    };
  });
}

/** Lê `v_products_public` para um conjunto de IDs. Falha da view não derruba a lista. */
async function fetchPublicProductRows(ids: string[]): Promise<ExternalPublicProductRow[]> {
  if (ids.length === 0) return [];
  try {
    const { data, error } = await externalSupabase
      .from("v_products_public")
      .select(PUBLIC_PRODUCT_COLUMNS)
      .in("id", ids);
    if (error) {
      console.warn("[useProducts] View pública de produtos indisponível:", error.message);
      return [];
    }
    return (data ?? []) as ExternalPublicProductRow[];
  } catch {
    // A view também pode estar inacessível (chave anônima sem GRANT): não derruba o hook.
    return [];
  }
}

/** Agrupa variações por produto preservando a ordem de primeiro aparecimento. */
function variantRowsToProducts(rows: ExternalVariantListing[]): DbProduct[] {
  const byProduct = new Map<string, ExternalVariantListing[]>();
  for (const row of rows) {
    const productId = row.product_id;
    if (!productId) continue;
    const group = byProduct.get(productId);
    if (group) group.push(row);
    else byProduct.set(productId, [row]);
  }
  return Array.from(byProduct.entries()).map(([productId, group]) =>
    variantGroupToProduct(productId, group),
  );
}

/**
 * Lê o catálogo externo em dois passos.
 *
 * Passo 1 resolve a página de IDs em `products` (onde só `id` é legível) — ou, quando há
 * busca, em `product_variants.name`, que é o único caminho com nome acessível.
 * Passo 2 enriquece esses IDs com as variações, que trazem galeria, cores e estoque.
 *
 * Retorna `null` quando o projeto externo não responde, para o caller cair no fallback.
 */
/**
 * Lê páginas de `product_variants` até `target` linhas distintas.
 *
 * A chave anônima não lê `products.name`, `products.category_id` nem `products.images`;
 * a única coluna de produto legível em `products` é o `id`. Por isso a vitrine é montada
 * a partir das variações — que trazem nome, SKU, cores, galeria e estoque — e o filtro de
 * relevância é feito aqui: primeiro as variações com imagem, que é o que a UI mostra.
 */
async function fetchVariantRows(opts: {
  search?: string;
  onlyWithImages?: boolean;
  target: number;
}): Promise<ExternalVariantListing[] | null> {
  const { search = "", onlyWithImages = false, target } = opts;
  const pageSize = Math.min(Math.max(target * 2, 40), 400);
  const collected: ExternalVariantListing[] = [];
  const seenProducts = new Set<string>();

  for (let offset = 0; offset < 2000; offset += pageSize) {
    let query = externalSupabase
      .from("product_variants")
      .select(VARIANT_COLUMNS)
      .eq("is_active", true)
      .order("sku")
      .range(offset, offset + pageSize - 1);
    if (search) query = query.ilike("name", `%${search}%`);
    if (onlyWithImages) query = query.not("selected_thumbnail", "is", null);

    const { data, error } = await query;
    if (error) {
      console.warn("[useProducts] Variações do catálogo externo indisponíveis:", error.message);
      return null;
    }
    collected.push(...(data ?? []));
    for (const row of data ?? []) {
      if (row.product_id) seenProducts.add(row.product_id);
    }
    if (!data || data.length < pageSize || seenProducts.size >= target) break;
  }

  if (collected.length === 0) return collected;

  // Uma página de produtos = uma página de linhas distintas: sem isso a última
  // linha de um produto podia cair na próxima página e o produto desaparecia.
  const ordered: string[] = [];
  for (const row of collected) {
    if (row.product_id && !ordered.includes(row.product_id)) ordered.push(row.product_id);
  }
  const allowed = new Set(ordered.slice(0, target));
  return collected.filter((row) => row.product_id && allowed.has(row.product_id));
}

async function fetchExternalProducts(opts: {
  search?: string;
  page?: number;
  pageSize?: number;
  onlyWithImages?: boolean;
}): Promise<{ products: DbProduct[]; total: number } | null> {
  const { search = "", page = 0, pageSize = 20, onlyWithImages = false } = opts;
  const from = page * pageSize;

  let ids: string[];
  let total: number;

  if (search) {
    // `products.name` é ilegível; a busca acontece nas variações e devolve os produtos
    // que têm ao menos uma cor/variante casando com o termo.
    // `limit` alto porque o mesmo produto aparece em várias variações e o corte de
    // página é feito sobre os `product_id` distintos.
    const { data: hits, error } = await externalSupabase
      .from("product_variants")
      .select("product_id")
      .ilike("name", `%${search}%`)
      .eq("is_active", true)
      .order("product_id")
      .limit(1000);
    if (error) {
      console.warn("[useProducts] Busca no catálogo externo falhou:", error.message);
      return null;
    }
    const unique = Array.from(new Set(hits.map((r) => r.product_id).filter(Boolean)));
    total = unique.length;
    ids = unique.slice(from, from + pageSize);
  } else if (onlyWithImages) {
    // O filtro `image_url is not null` não existe em `products` para esta chave:
    // a seleção por imagem é feita nas variações, com a mesma paginação da grade.
    const rows = await fetchVariantRows({ onlyWithImages: true, target: from + pageSize });
    if (!rows) return null;
    const products = variantRowsToProducts(rows);
    const withImage = products.filter((p) => Boolean(p.primary_image_url || p.image_url));
    return { products: withImage.slice(from, from + pageSize), total: withImage.length };
  } else {
    const {
      data: idRows,
      error,
      count,
    } = await externalSupabase
      .from("products")
      .select("id", { count: "exact" })
      .eq("is_active", true)
      .eq("is_deleted", false)
      .order("id")
      .range(from, from + pageSize - 1);
    if (error) {
      console.warn("[useProducts] Catálogo externo indisponível:", error.message);
      return null;
    }
    ids = idRows.map((r) => r.id);
    total = count || 0;
  }

  if (ids.length === 0) return { products: [], total };

  const { data: variantRows, error: variantError } = await externalSupabase
    .from("product_variants")
    .select(VARIANT_COLUMNS)
    .in("product_id", ids)
    .eq("is_active", true);
  if (variantError) {
    console.warn("[useProducts] Variações indisponíveis:", variantError.message);
    return null;
  }

  const products = variantRowsToProducts(variantRows ?? []);
  // Preserva a ordem da página de IDs; produtos sem variação ativa ainda aparecem.
  const byId = new Map(products.map((p) => [p.id, p]));
  const ordered = ids.map((id) => byId.get(id)).filter((p): p is DbProduct => Boolean(p));

  // Página só com produtos que não têm variação ativa (ex.: primeira página em `order=id`):
  // refaz a seleção a partir das variações, que é onde estão nome, imagem e estoque.
  if (ordered.length === 0 && ids.length > 0) {
    const rows = await fetchVariantRows({ search, target: from + pageSize });
    if (!rows) return null;
    const fallbackProducts = variantRowsToProducts(rows);
    return {
      products: fallbackProducts.slice(from, from + pageSize),
      total: Math.max(total, fallbackProducts.length),
    };
  }

  // Nome oficial do produto e foto principal só existem em `v_products_public`, e é
  // também de lá que sai o produto sem variação ativa (que antes sumia da vitrine).
  const publicRows = await fetchPublicProductRows(ids);
  const filled = mergePublicProducts(ordered, publicRows);
  const publicById = new Map(publicRows.map((row) => [row.id, row] as const));
  const orphanIds = ids.filter((id) => !byId.has(id) && publicById.has(id));
  if (orphanIds.length > 0) {
    const orphans = orphanIds.map((id) =>
      publicProductRowToProduct(publicById.get(id) as ExternalPublicProductRow),
    );
    const withOrphans = new Map([...filled, ...orphans].map((p) => [p.id, p] as const));
    const complete = ids.map((id) => withOrphans.get(id)).filter((p): p is DbProduct => Boolean(p));
    return { products: complete, total };
  }

  return { products: filled, total };
}

/**
 * Busca produtos priorizando o catálogo externo e caindo para `catalog_products`
 * do projeto principal apenas se o externo estiver fora do ar.
 */
async function fetchProductsWithFallback(opts: {
  search?: string;
  categoryId?: string;
  page?: number;
  pageSize?: number;
  onlyWithImages?: boolean;
}): Promise<{ products: DbProduct[]; total: number }> {
  const { onlyWithImages = false } = opts;

  // Cache por aba: se o externo falhou, não repetir a tentativa a cada render.
  const cacheKey = `external_supabase_failed_${opts.page}_${opts.pageSize}`;
  if (CATALOG_PLACEHOLDER_ENABLED && typeof window !== "undefined") {
    if (sessionStorage.getItem(cacheKey)) return fallbackToMain(opts);
  }

  try {
    const result = await fetchExternalProducts(opts);
    if (!result) {
      // A UI precisa saber que a busca falhou: lista vazia faria o vendedor
      // concluir que o cat?logo n?o tem produtos.
      if (!CATALOG_PLACEHOLDER_ENABLED) {
        throw new Error("Catálogo indisponível");
      }
      if (typeof window !== "undefined") sessionStorage.setItem(cacheKey, "1");
      return fallbackToMain(opts);
    }
    if (result.products.length === 0 && !result.total) {
      return fallbackToMain(opts);
    }
    // `onlyWithImages` é aplicado na seleção das variações, porque o filtro no banco
    // dependeria de `products.primary_image_url`, coluna que a chave anônima não lê.
    const products = onlyWithImages
      ? result.products.filter((p) => Boolean(p.primary_image_url || p.image_url))
      : result.products;
    return { products, total: result.total };
  } catch (err: unknown) {
    console.warn(
      "[useProducts] Catálogo externo lançou exceção:",
      err instanceof Error ? err.message : err,
    );
    if (!CATALOG_PLACEHOLDER_ENABLED) {
      const causa = new Error(
        `Catálogo indisponível: ${err instanceof Error ? err.message : String(err)}`,
      );
      (causa as Error & { cause?: unknown }).cause = err;
      throw causa;
    }
    if (typeof window !== "undefined") sessionStorage.setItem(cacheKey, "1");
    return fallbackToMain(opts);
  }
}

/**
 * Último recurso: `catalog_products` do projeto principal.
 *
 * Essa tabela é só uma amostra de demonstração (dezenas de linhas, quase nenhuma com
 * imagem). Por isso a vitrine devolve lista vazia com `total: 0` em vez de mostrar
 * produto de exemplo quando o catálogo real não responde — a UI exibe o estado
 * "catálogo indisponível", que não engana o vendedor.
 */
async function fallbackToMain(opts: {
  search?: string;
  categoryId?: string;
  page?: number;
  pageSize?: number;
  onlyWithImages?: boolean;
}): Promise<{ products: DbProduct[]; total: number }> {
  const { search = "", page = 0, pageSize = 20, onlyWithImages = false } = opts;
  if (!CATALOG_PLACEHOLDER_ENABLED) return { products: [], total: 0 };
  try {
    let q = supabase
      .from("catalog_products")
      .select(
        "id,name,sku,material,colors,image_url,user_id,organization_id,active,created_at,updated_at",
        { count: "exact" },
      )
      .eq("active", true)
      .order("name")
      .range(page * pageSize, (page + 1) * pageSize - 1);

    // Virgula e parenteses fecham o `or()` do PostgREST e o erro caia no catch,
    // devolvendo catalogo vazio em silencio.
    const term = search.replace(/[%(),]/g, "").trim();
    if (term) {
      q = q.or(`name.ilike.%${term}%,sku.ilike.%${term}%`);
    }
    if (onlyWithImages) {
      q = q.not("image_url", "is", null);
    }

    const { data, error, count } = await q;
    if (error) {
      console.error("[useProducts] Fallback also failed:", error.message);
      return { products: [], total: 0 };
    }

    // Adaptar para DbProduct
    const products: DbProduct[] = (data || []).map((row: unknown) => {
      const p = row as Record<string, unknown>;
      return {
        id: p.id as string,
        name: p.name as string,
        description: (p.material as string | null) ?? null,
        short_description: (p.material as string) || "",
        sku: p.sku as string,
        category_id: null,
        supplier_id: null,
        primary_image_url: p.image_url as string | null,
        images: [],
        image_url: p.image_url as string | null,
        allows_personalization: true,
        personalization_areas: [],
        engraving_type: null,
        colors: (p.colors as string[] | null) ?? [],
        materials: [],
        dimensions: null,
        weight_g: null,
        length_cm: null,
        width_cm: null,
        height_cm: null,
        diameter_cm: null,
        shape_type: null,
        is_active: p.active as boolean,
        stock_quantity: 0,
        brand: null,
        slug: (p.sku as string | undefined)?.toLowerCase().replace(/\s+/g, "-") || "",
        is_kit: false,
        is_textil: false,
        has_colors: false,
        min_quantity: 50,
        supply_mode: null,
      };
    });

    return { products, total: count || 0 };
  } catch (err: unknown) {
    console.error("[useProducts] Fallback exception:", err instanceof Error ? err.message : err);
    return { products: [], total: 0 };
  }
}

/** Fetch active products with pagination and search */
export function useProducts(options?: {
  search?: string;
  categoryId?: string;
  page?: number;
  pageSize?: number;
  onlyWithImages?: boolean;
}) {
  const {
    search = "",
    categoryId,
    page = 0,
    pageSize = 20,
    onlyWithImages = false,
  } = options || {};

  return useQuery({
    queryKey: ["products", search, categoryId, page, pageSize, onlyWithImages],
    queryFn: () =>
      fetchProductsWithFallback({ search, categoryId, page, pageSize, onlyWithImages }),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

/** Resolve o id do produto quando o link traz o id de uma variação. */
async function findProductIdByVariantId(variantId: string): Promise<string | null> {
  try {
    const { data, error } = await externalSupabase
      .from("product_variants")
      .select("product_id")
      .eq("id", variantId)
      .maybeSingle();
    if (error) return null;
    return (data as { product_id?: string } | null)?.product_id ?? null;
  } catch {
    return null;
  }
}

/** Detalhe do produto. Aceita o id do produto ou o da variação (é o que vem na URL). */
export function useProduct(productId: string | null) {
  return useQuery({
    queryKey: ["product", productId],
    queryFn: async () => {
      if (!productId) return null;
      // A URL do site pode trazer o id de uma variação em vez do id do produto.
      const lookupIds = [await findProductIdByVariantId(productId), productId].filter(
        (id): id is string => !!id,
      );
      try {
        // `products` só expõe id/is_active/is_deleted para a chave anônima;
        // a variação carrega nome, SKU e imagens.
        const { data, error } = await externalSupabase
          .from("product_variants")
          .select(VARIANT_COLUMNS)
          .in("product_id", lookupIds)
          .eq("is_active", true);
        if (!error && data) {
          const products = variantRowsToProducts(data);
          if (products.length > 0) {
            const [filled] = mergePublicProducts(products, await fetchPublicProductRows(lookupIds));
            return filled ?? products[0];
          }
        }
      } catch {
        // Fallback abaixo
      }
      // Produto sem variação ativa: a view pública ainda traz nome, foto e categoria.
      const [publicRow] = await fetchPublicProductRows(lookupIds);
      if (publicRow) return publicProductRowToProduct(publicRow);
      // Produto real que o catálogo não conhece não vira produto de exemplo.
      return null;
    },
    enabled: !!productId,
  });
}

/** Fetch product images */
export function useProductImages(productId: string | null) {
  return useQuery({
    queryKey: ["product-images", productId],
    queryFn: async () => {
      if (!productId) return [];
      try {
        // `product_images` também está bloqueada para a chave anônima; as imagens
        // vivem em `product_variants.images`.
        const { data, error } = await externalSupabase
          .from("product_variants")
          .select("images")
          .eq("product_id", productId)
          .eq("is_active", true);
        if (!error && data) {
          const urls = new Set<string>();
          for (const row of data) {
            for (const url of row.images ?? []) if (url) urls.add(url);
          }
          return Array.from(urls).map(
            (url, i) =>
              ({
                id: url,
                product_id: productId,
                variant_id: null,
                color_id: null,
                url_cdn: url,
                url_original: url,
                filename: url.split("/").pop() || url,
                image_type: i === 0 ? "main" : "detail",
                is_primary: i === 0,
                display_order: i,
                applies_to_color: false,
                alt_text: null,
                title_text: null,
                is_active: true,
              }) as DbProductImage,
          );
        }
      } catch {
        // Fallback abaixo
      }
      // Sem fallback para imagens - retornar vazio
      return [];
    },
    enabled: !!productId,
  });
}

/** Fetch product variants */
export function useProductVariants(productId: string | null) {
  return useQuery({
    queryKey: ["product-variants", productId],
    queryFn: async () => {
      if (!productId) return [];
      try {
        const { data, error } = await externalSupabase
          .from("product_variants")
          .select(
            "id,product_id,sku,name,attributes,stock_quantity,color_id,color_name,color_hex,size_code,images,selected_thumbnail,is_active",
          )
          .eq("product_id", productId)
          .eq("is_active", true);
        if (!error && data) {
          return data.map((row): DbProductVariant => ({
            id: row.id,
            product_id: row.product_id,
            sku: row.sku,
            name: row.name,
            attributes: toAttributesJson(row.attributes),
            stock_quantity: row.stock_quantity,
            color_name: row.color_name,
            color_hex: row.color_hex,
            // `selected_thumbnail` é a foto curada da variação; usar como fallback
            // quando a variação não tem galeria própria.
            selected_thumbnail: row.selected_thumbnail || (row.images ?? [])[0] || null,
            is_active: row.is_active,
          }));
        }
      } catch {
        // Fallback abaixo
      }
      // Sem fallback para variants
      return [];
    },
    enabled: !!productId,
  });
}

/** Fetch print area techniques (personalization areas) */
export function usePrintAreaTechniques(productId: string | null) {
  return useQuery({
    queryKey: ["print-areas", productId],
    queryFn: async () => {
      if (!productId) return [];
      try {
        // `select("*")` devolve 401: a chave anônima não tem GRANT em todas as
        // colunas desta tabela. A lista abaixo é exatamente o que a API libera.
        const { data, error } = await externalSupabase
          .from("print_area_techniques")
          .select(
            "id,product_id,tabela_preco_id,max_width,max_height,is_curved,shape,location_code,location_name,location_order,is_active",
          )
          .eq("product_id", productId)
          .eq("is_active", true)
          .order("location_order");
        if (!error && data) {
          return data.map((row): DbPrintAreaTechnique => ({
            id: row.id,
            product_id: row.product_id,
            tabela_preco_id: row.tabela_preco_id,
            max_width: row.max_width,
            max_height: row.max_height,
            is_curved: row.is_curved,
            shape: row.shape,
            location_code: row.location_code,
            // 804 das linhas reais têm `location_name` nulo: cair no código da
            // área evita "null" no título do mockup.
            location_name: row.location_name ?? row.location_code,
            location_order: row.location_order ?? 0,
            is_active: row.is_active,
          }));
        }
      } catch {
        // Fallback abaixo
      }
      // Sem fallback para print areas
      return [];
    },
    enabled: !!productId,
  });
}

/**
 * Técnicas de gravação que a origem libera para um produto.
 *
 * `print_area_techniques` só traz `tabela_preco_id`, e a tabela de preço não é
 * legível para a chave anônima — por isso a lista de técnicas não chegava na tela.
 * `v_site_product_techniques` é pública e resolve a técnica pelo **SKU** das
 * variações; `v_personalization_techniques_public` dá nome e código.
 */
export function useProductTechniques(skus: string[]) {
  const skuList = Array.from(new Set(skus.filter(Boolean))).sort();

  return useQuery({
    queryKey: ["product-techniques", skuList],
    queryFn: async (): Promise<ExternalProductTechniqueRow[]> => {
      if (skuList.length === 0) return [];
      const { data, error } = await externalSupabase
        .from("v_site_product_techniques")
        .select(
          "sku,tecnica,nome_amigavel,area,area_nome,cores_maximas,minimo_unidades,prazo_dias_uteis",
        )
        .in("sku", skuList)
        .order("area")
        .order("nome_amigavel");
      if (error) {
        console.warn("[useProducts] Técnicas do catálogo externo indisponíveis:", error.message);
        return [];
      }
      return data ?? [];
    },
    enabled: skuList.length > 0,
    staleTime: 10 * 60 * 1000,
  });
}

/** Fetch categories */
export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      try {
        // Só os nós-folha (filhos diretos das raízes) têm `products_count` real; os pais
        // agregam os filhos. Ordenar por volume coloca o que vende no topo do filtro.
        const { data, error } = await externalSupabase
          .from("categories")
          .select(
            "id,name,slug,parent_id,image_url,is_active,level,full_path_readable,products_count",
          )
          .eq("is_active", true)
          .gt("products_count", 0)
          .order("products_count", { ascending: false })
          .limit(300);
        if (!error && data) return data;
      } catch {
        // Fallback abaixo
      }
      // Fallback: usar product_categories do Supabase principal
      const { data, error } = await supabase
        .from("product_categories")
        .select("id,name,description,user_id,organization_id,created_at")
        .order("name");
      if (error) return [];
      return (data || []).map((row: unknown) => {
        const c = row as Record<string, unknown>;
        return {
          id: c.id as string,
          name: c.name as string,
          slug: (c.name as string).toLowerCase().replace(/\s+/g, "-"),
          parent_id: null,
          image_url: null,
          is_active: true,
          level: 0,
          full_path_readable: c.name,
          products_count: 0,
        };
      }) as DbCategory[];
    },
    staleTime: 10 * 60 * 1000,
  });
}

/** Get best image URL for a product */
export function getProductImageUrl(
  product: Pick<DbProduct, "primary_image_url" | "image_url">,
): string {
  return product.primary_image_url || product.image_url || "/placeholder.svg";
}
