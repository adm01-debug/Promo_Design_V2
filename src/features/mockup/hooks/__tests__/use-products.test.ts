import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";
import {
  useProducts,
  useProduct,
  usePrintAreaTechniques,
  useProductTechniques,
} from "../use-products";

/**
 * O catálogo externo (`doufsxqlfjyuvxuezpln`) bloqueia por coluna na tabela `products`:
 * a chave anônima só lê `id`, `is_active` e `is_deleted`. Qualquer select com `name`,
 * `sku` ou `primary_image_url` volta 400/401 e o app caía no fallback de 36 produtos
 * sem imagem. Estes testes travam o contrato: a listagem usa `products` apenas para os
 * IDs e lê os dados visíveis de `product_variants`.
 */

type Row = Record<string, unknown>;

const PRODUCT_IDS = ["p-1", "p-2"];
const VARIANT_ROWS: Row[] = [
  {
    id: "v-1",
    product_id: "p-1",
    sku: "CAN-001",
    name: "Caneca Porcelana 300ml",
    color_name: "Branco",
    color_hex: "#FFFFFF",
    size_code: null,
    stock_quantity: 5,
    images: ["https://cdn.example/a.jpg", "https://cdn.example/b.jpg"],
    selected_thumbnail: "https://cdn.example/thumb-a.jpg",
  },
  {
    id: "v-2",
    product_id: "p-1",
    sku: "CAN-001",
    name: "Caneca Porcelana 300ml",
    color_name: "Azul",
    color_hex: "#0000FF",
    size_code: null,
    stock_quantity: 7,
    images: ["https://cdn.example/c.jpg"],
    selected_thumbnail: null,
  },
];

/**
 * Linhas reais de `print_area_techniques`: 804 das linhas do catálogo têm
 * `location_name`/`location_order` nulos, por isso a UI precisa de um fallback.
 */
const PRINT_AREA_ROWS: Row[] = [
  {
    id: "pa-1",
    product_id: "p-1",
    tabela_preco_id: "tp-1",
    max_width: 8,
    max_height: 14,
    is_curved: false,
    shape: "rectangle",
    location_code: "LADO-A",
    location_name: "Lado A",
    location_order: 1,
    is_active: true,
  },
  {
    id: "pa-2",
    product_id: "p-1",
    tabela_preco_id: "tp-1",
    max_width: 6,
    max_height: 6,
    is_curved: false,
    shape: "circle",
    location_code: "TAMPA",
    location_name: null,
    location_order: null,
    is_active: true,
  },
];

/** Colunas realmente bloqueadas à chave anônima no projeto externo. */
const BLOCKED_PRODUCT_COLUMNS = [
  "name",
  "sku",
  "primary_image_url",
  "image_url",
  "category_id",
  "brand",
  "slug",
  "colors",
  "dimensions",
];

/** `v_site_product_techniques`: técnica publicada por SKU, sem `product_id`. */
const TECHNIQUE_ROWS: Row[] = [
  {
    sku: "CAN-001",
    tecnica: "SERIUV-CIL-02",
    nome_amigavel: "Serigrafia Vinílica | Cilíndrica | Lado A",
    area: "LADO-A",
    area_nome: "Lado A",
    cores_maximas: 1,
    minimo_unidades: 50,
    prazo_dias_uteis: 5,
  },
  {
    sku: "CAN-001",
    tecnica: "LASER-CO2-01",
    nome_amigavel: "Gravação Laser CO2 | Tampa",
    area: "TAMPA",
    area_nome: "Tampa",
    cores_maximas: null,
    minimo_unidades: 50,
    prazo_dias_uteis: 3,
  },
];

/** `v_products_public`: nome/foto oficial do produto, inclusive sem variação ativa. */
const PUBLIC_PRODUCT_ROWS: Row[] = [
  {
    id: "p-1",
    name: "Caneca Porcelana 300ml",
    description: "Caneca em porcelana.",
    short_description: null,
    slug: "caneca-porcelana-300ml",
    category_id: "cat-1",
    brand: "Promo",
    primary_image_url: "https://cdn.example/oficial-p1.jpg",
    primary_image_fallback_url: null,
    set_image_url: null,
    og_image_url: null,
    images: ["https://cdn.example/oficial-p1.jpg"],
  },
  {
    id: "p-2",
    name: "Squeeze Inox 750ml",
    description: "Squeeze térmico.",
    short_description: null,
    slug: "squeeze-inox-750ml",
    category_id: "cat-2",
    brand: null,
    primary_image_url: "https://cdn.example/oficial-p2.jpg",
    primary_image_fallback_url: null,
    set_image_url: null,
    og_image_url: null,
    images: ["https://cdn.example/oficial-p2.jpg"],
  },
];

const externalSelects: { table: string; columns: string }[] = [];

function makeChain(table: string, columns: string, rows: Row[], count: number | null) {
  const chain: Row = {};
  const self = () => chain;
  for (const method of ["eq", "neq", "ilike", "in", "not", "order", "limit", "range"]) {
    chain[method] = vi.fn(self);
  }
  chain.select = vi.fn(self);
  chain.maybeSingle = vi.fn(async () => ({ data: rows[0] ?? null, error: null }));
  chain.single = vi.fn(async () => ({ data: rows[0] ?? null, error: null }));
  chain.then = (resolve: (v: unknown) => unknown) =>
    Promise.resolve({ data: rows, error: null, count }).then(resolve);
  externalSelects.push({ table, columns });
  return chain;
}

/**
 * `product_variants` de verdade: `eq("id", x)` casa com a variação, `in("product_id", ids)`
 * casa com as variações daqueles produtos e id desconhecido não devolve linha nenhuma.
 */
function variantChain(columns: string) {
  const chain: Row = {};
  const self = () => chain;
  let matched: Row[] = [];
  const apply = (column: string, value: unknown) => {
    if (column === "id") matched = VARIANT_ROWS.filter((r) => r.id === value);
    if (column === "product_id") {
      const ids = Array.isArray(value) ? value : [value];
      matched = VARIANT_ROWS.filter((r) => ids.includes(r.product_id as string));
    }
  };
  for (const method of ["eq", "neq", "ilike", "not", "order", "limit", "range"]) {
    chain[method] = vi.fn((column: string, value: unknown) => {
      if (method === "eq") apply(column, value);
      return chain;
    });
  }
  chain.in = vi.fn((column: string, values: unknown[]) => {
    if (column === "product_id") apply(column, values);
    return chain;
  });
  chain.select = vi.fn(self);
  chain.maybeSingle = vi.fn(async () => ({ data: matched[0] ?? null, error: null }));
  chain.single = vi.fn(async () => ({ data: matched[0] ?? null, error: null }));
  chain.then = (resolve: (v: unknown) => unknown) =>
    Promise.resolve({ data: matched, error: null, count: matched.length }).then(resolve);
  externalSelects.push({ table: "product_variants", columns });
  return chain;
}

vi.mock("@/lib/external-supabase", () => ({
  externalSupabase: {
    from: (table: string) => ({
      select: (columns: string) => {
        if (table === "products") {
          const requested = columns.split(",").map((c) => c.trim());
          const blocked = requested.filter((c) =>
            BLOCKED_PRODUCT_COLUMNS.includes(c.replace(/[()]/g, "")),
          );
          if (blocked.length > 0) {
            // Comportamento real do PostgREST/Supabase para coluna sem GRANT.
            return makeChain(table, columns, [], null);
          }
          return makeChain(
            table,
            columns,
            PRODUCT_IDS.map((id) => ({ id })),
            PRODUCT_IDS.length,
          );
        }
        if (table === "product_variants") {
          // `eq("id", x)` na consulta de `product_id` devolve `product_id` do id pedido.
          if (columns.trim() === "product_id") {
            idsAsked = [];
            return variantLookupChain();
          }
          return makeChain(table, columns, VARIANT_ROWS, VARIANT_ROWS.length);
        }
        if (table === "print_area_techniques") {
          return makeChain(table, columns, PRINT_AREA_ROWS, PRINT_AREA_ROWS.length);
        }
        if (table === "v_products_public") {
          const requested = columns.split(",").map((c) => c.trim());
          // `select("*")` devolve 42501 e coluna fora do GRANT devolve 400.
          if (requested.includes("*")) return makeChain(table, columns, [], 0);
          const ids = PUBLIC_PRODUCT_ROWS.filter((r) => idsAsked.includes(r.id as string));
          return makeChain(table, columns, ids, ids.length);
        }
        if (table === "v_site_product_techniques") {
          return makeChain(table, columns, TECHNIQUE_ROWS, TECHNIQUE_ROWS.length);
        }
        return makeChain(table, columns, [], 0);
      },
    }),
  },
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => makeChain("catalog_products", "*", [{ id: "fallback-1" }], 1),
  },
}));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

beforeEach(() => {
  externalSelects.length = 0;
  if (typeof window !== "undefined") window.sessionStorage.clear();
});

describe("useProducts — catálogo externo com RLS por coluna", () => {
  it("não pede colunas bloqueadas de products", async () => {
    const { result } = renderHook(() => useProducts({ pageSize: 2 }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const productSelects = externalSelects.filter((s) => s.table === "products");
    expect(productSelects.length).toBeGreaterThan(0);
    for (const call of productSelects) {
      const requested = call.columns.split(",").map((c) => c.trim().replace(/[()]/g, ""));
      for (const column of requested) {
        expect(BLOCKED_PRODUCT_COLUMNS).not.toContain(column);
      }
    }
  });

  it("devolve o total real do catálogo externo, não o fallback de 36", async () => {
    const { result } = renderHook(() => useProducts({ pageSize: 2 }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.total).toBe(2);
    expect(result.current.data?.products.map((p) => p.id)).not.toContain("fallback-1");
  });

  it("agrega as variações de um produto em um único item com galeria e cores", async () => {
    const { result } = renderHook(() => useProducts({ pageSize: 2 }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const products = result.current.data?.products ?? [];
    const product = products.find((p) => p.id === "p-1")!;
    expect(product.name).toBe("Caneca Porcelana 300ml");
    expect(product.colors).toEqual(["Branco", "Azul"]);
    expect(product.stock_quantity).toBe(12);
    expect(product.images).toContain("https://cdn.example/thumb-a.jpg");
    expect(product.primary_image_url).toBe("https://cdn.example/thumb-a.jpg");
  });

  it("não troca produto real por produto de exemplo da tabela local", async () => {
    // Id que não é de variação nem de produto: `catalog_products` guarda 36 linhas de
    // demonstração e antes o detalhe devolvia uma delas no lugar do produto pedido.
    const { result } = renderHook(() => useProduct("v-1"), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.id).toBe("p-1");
  });

  it("não devolve produto nenhum para id desconhecido", async () => {
    const { result } = renderHook(() => useProduct("produto-que-nao-existe"), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
    // `catalog_products` guarda 36 produtos de demonstração; o detalhe não pode caçar por lá.
    expect(externalSelects.some((s) => s.table === "catalog_products")).toBe(false);
  });

  it("mostra o produto sem variação ativa, com nome e foto da view pública", async () => {
    const { result } = renderHook(() => useProducts({ pageSize: 2 }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const products = result.current.data?.products ?? [];
    // p-2 não tem nenhuma variação ativa: antes ele sumia da vitrine.
    expect(products.map((p) => p.id)).toEqual(["p-1", "p-2"]);
    const semVariacao = products.find((p) => p.id === "p-2");
    expect(semVariacao?.name).toBe("Squeeze Inox 750ml");
    expect(semVariacao?.primary_image_url).toBe("https://cdn.example/oficial-p2.jpg");
    expect(semVariacao?.category_id).toBe("cat-2");
    // As variações continuam mandando no que elas têm de verdade.
    const comVariacao = products.find((p) => p.id === "p-1");
    expect(comVariacao?.colors).toEqual(["Branco", "Azul"]);
    expect(comVariacao?.stock_quantity).toBe(12);
  });

  it("lê a view pública por colunas explícitas, nunca select('*')", async () => {
    const { result } = renderHook(() => useProducts({ pageSize: 2 }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const calls = externalSelects.filter((s) => s.table === "v_products_public");
    expect(calls.length).toBeGreaterThan(0);
    for (const call of calls) expect(call.columns).not.toContain("*");
  });

  it("aplica onlyWithImages usando a galeria das variações", async () => {
    const { result } = renderHook(() => useProducts({ pageSize: 2, onlyWithImages: true }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const products = result.current.data?.products ?? [];
    expect(products).toHaveLength(1);
    expect(products[0].primary_image_url).toBeTruthy();
  });
});

describe("usePrintAreaTechniques — colunas liberadas e campos nulos", () => {
  it("não pede select('*'), que devolve 401 na chave anônima", async () => {
    const { result } = renderHook(() => usePrintAreaTechniques("p-1"), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const calls = externalSelects.filter((s) => s.table === "print_area_techniques");
    expect(calls).toHaveLength(1);
    expect(calls[0].columns).not.toContain("*");
    for (const column of calls[0].columns.split(",").map((c) => c.trim())) {
      expect(column).not.toBe("");
    }
  });

  it("cai no código da área quando location_name/location_order vêm nulos", async () => {
    const { result } = renderHook(() => usePrintAreaTechniques("p-1"), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const rows = result.current.data ?? [];
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.location_name)).toEqual(["Lado A", "TAMPA"]);
    expect(rows.map((r) => r.location_order)).toEqual([1, 0]);
    expect(rows.map((r) => r.max_width)).toEqual([8, 6]);
  });
});

describe("useProductTechniques — técnicas de gravação ligadas ao SKU", () => {
  it("lê v_site_product_techniques (pública) e não a tabela de preços (bloqueada)", async () => {
    const { result } = renderHook(() => useProductTechniques(["CAN-001", "CAN-001"]), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const calls = externalSelects.filter((s) => s.table === "v_site_product_techniques");
    expect(calls).toHaveLength(1);
    expect(calls[0].columns).toContain("tecnica");
    expect(result.current.data?.map((t) => t.area)).toEqual(["LADO-A", "TAMPA"]);
    expect(result.current.data?.[0].nome_amigavel).toContain("Serigrafia");
  });

  it("não consulta o catálogo quando não há SKU", async () => {
    const { result } = renderHook(() => useProductTechniques([]), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(externalSelects.filter((s) => s.table === "v_site_product_techniques")).toHaveLength(0);
  });
});

describe("useProducts — nunca mostrar produto de exemplo", () => {
  it("devolve lista vazia com total 0 quando o catálogo real não responde", async () => {
    // Simula o externo fora do ar: `useProducts` recai em `fallbackToMain`, que antes
    // despejava as 36 linhas fictícias de `catalog_products`.
    const external = await import("@/lib/external-supabase");
    const spy = vi.spyOn(external.externalSupabase, "from").mockImplementation(() => {
      throw new Error("network down");
    });

    const { result } = renderHook(() => useProducts({ pageSize: 20 }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.products).toHaveLength(0);
    expect(result.current.data?.total).toBe(0);

    spy.mockRestore();
  });
});
