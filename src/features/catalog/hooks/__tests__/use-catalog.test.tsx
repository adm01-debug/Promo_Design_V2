import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const falhas = vi.hoisted(() => new Set<string>());

vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      const resposta = () =>
        Promise.resolve(
          falhas.has(table)
            ? { data: null, error: new Error("fora do ar"), count: null }
            : { data: [], error: null, count: 0 },
        );
      const query = {
        select: () => query,
        order: () => (table === "product_categories" ? resposta() : query),
        range: () => resposta(),
      };
      return query;
    },
  },
}));

import { useCatalog } from "../use-catalog";

const render = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return renderHook(() => useCatalog(), { wrapper });
};

describe("useCatalog — falha ao carregar", () => {
  beforeEach(() => falhas.clear());

  it.each(["product_categories", "catalog_products"])(
    "avisa a falha de %s e refaz só o que faltou",
    async (table) => {
      falhas.add(table);
      const { result } = render();
      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(result.current.isLoading).toBe(false);

      falhas.clear();
      await result.current.refetch();
      await waitFor(() => expect(result.current.isError).toBe(false));
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.products).toEqual([]);
    },
  );
});
