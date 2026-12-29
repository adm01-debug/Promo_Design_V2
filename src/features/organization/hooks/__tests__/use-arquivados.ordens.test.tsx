import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const banco = vi.hoisted(() => ({
  linhas: [] as Record<string, unknown>[],
  podeMudar: true,
  recusa: null as Error | null,
  rpc: vi.fn(),
  erro: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: banco.erro } }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: banco.rpc,
    from: (tabela: string) => {
      expect(tabela).toBe("service_orders");
      let org: unknown;
      const leitura = {
        eq: (_coluna: string, valor: unknown) => ((org = valor), leitura),
        not: () => leitura,
        order: () => leitura,
        limit: async () => ({
          data: banco.linhas.filter((l) => l.organization_id === org && l.deleted_at),
          error: null,
        }),
      };
      return {
        select: () => leitura,
        update: (mudanca: Record<string, unknown>) => ({
          eq: (_coluna: string, id: unknown) => ({
            select: async () => {
              if (banco.recusa) return { data: null, error: banco.recusa };
              const alvo = banco.podeMudar ? banco.linhas.filter((l) => l.id === id) : [];
              alvo.forEach((l) => Object.assign(l, mudanca));
              return { data: alvo.map((l) => ({ id: l.id })), error: null };
            },
          }),
        }),
      };
    },
  },
}));

import { useArquivados } from "../use-arquivados";

function abre() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return renderHook(() => useArquivados("org", "service_orders", true), { wrapper });
}

describe("useArquivados — ordens de serviço", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    banco.podeMudar = true;
    banco.recusa = null;
    banco.linhas = [
      {
        id: "os-1",
        organization_id: "org",
        os_number: "2026-01",
        client_name: "Acme",
        deleted_at: "2026-12-28T12:00:00Z",
      },
      { id: "os-2", organization_id: "org", os_number: "2026-02", client_name: "Beta" },
    ];
  });

  it("lista só as arquivadas e devolve", async () => {
    const { result } = abre();
    await waitFor(() => expect(result.current.itens).toHaveLength(1));
    expect(result.current.itens[0].nome).toBe("OS 2026-01 · Acme");
    expect(banco.rpc).not.toHaveBeenCalled();

    await act(() => result.current.devolver.mutateAsync("os-1"));
    await waitFor(() => expect(result.current.itens).toHaveLength(0));
    expect(banco.linhas[0].deleted_at).toBeNull();
  });

  it("avisa quando o banco não deixa devolver", async () => {
    banco.podeMudar = false;
    const { result } = abre();
    await waitFor(() => expect(result.current.itens).toHaveLength(1));
    await act(async () => {
      await result.current.devolver.mutateAsync("os-1").catch(() => undefined);
    });
    expect(banco.erro).toHaveBeenCalledWith("Não foi possível devolver. Tente novamente.");
  });

  it("explica quando o item do pedido já tem outra O.S. ativa", async () => {
    banco.recusa = Object.assign(
      new Error(
        'duplicate key value violates unique constraint "uq_service_orders_item_do_pedido"',
      ),
      { code: "23505" },
    );
    const { result } = abre();
    await waitFor(() => expect(result.current.itens).toHaveLength(1));
    await act(async () => {
      await result.current.devolver.mutateAsync("os-1").catch(() => undefined);
    });
    expect(banco.erro).toHaveBeenCalledWith(
      "Este item do pedido já tem outra O.S. ativa. Cancele a outra antes.",
    );
  });
});
