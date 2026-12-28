import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/**
 * O.S. criada na organização e lida pelo time (achado crítico da auditoria de
 * 26/12/2026). Antes: o insert não enviava `organization_id`, então o banco
 * recusava pela policy "Org designers+ can create service orders" (ou a O.S.
 * nascia sem dono). A leitura também não filtrava a organização ativa.
 */

type Linha = Record<string, unknown>;

const estado = {
  orgAtiva: "org-a" as string | null,
  linhas: [] as Linha[],
  inserts: [] as Linha[],
  falharInsert: false,
  erroSelect: null as { message: string; code?: string } | null,
};

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "user-1" }, session: null, loading: false }),
}));

vi.mock("@/hooks/use-organization", () => ({
  useOrganizations: () => ({ currentOrgId: estado.orgAtiva }),
}));

vi.mock("@/integrations/supabase/client", () => {
  function consultaSelect() {
    const filtros: Array<[string, unknown]> = [];
    const builder: Record<string, unknown> = {
      select: () => builder,
      eq: (coluna: string, valor: unknown) => {
        filtros.push([coluna, valor]);
        return builder;
      },
      is: (coluna: string, valor: unknown) => {
        filtros.push([coluna, valor]);
        return builder;
      },
      or: () => builder,
      gte: () => builder,
      lte: () => builder,
      order: () => builder,
      range: async () => {
        if (estado.erroSelect) return { data: null, error: estado.erroSelect, count: null };
        const visiveis = estado.linhas.filter((l) =>
          filtros.every(([coluna, valor]) => (l[coluna] ?? null) === valor),
        );
        return { data: visiveis, error: null, count: visiveis.length };
      },
    };
    return builder;
  }

  function consultaInsert() {
    const builder = {
      select: () => builder,
      single: async () => {
        if (estado.falharInsert) {
          return {
            data: null,
            error: {
              code: "42501",
              message: 'new row violates row-level security policy for table "service_orders"',
            },
          };
        }
        const nova = { id: `os-${estado.inserts.length + 1}`, status: "aberta", ...ultimoInsert };
        estado.inserts.push(ultimoInsert);
        estado.linhas.push(nova);
        return { data: nova, error: null };
      },
    };
    let ultimoInsert: Linha = {};
    return {
      insert: (linha: Linha) => {
        ultimoInsert = linha;
        return builder;
      },
    };
  }

  return {
    supabase: {
      from: (tabela: string) => {
        if (tabela !== "service_orders") throw new Error(`tabela inesperada: ${tabela}`);
        return Object.assign(consultaSelect(), consultaInsert());
      },
      auth: { getUser: async () => ({ data: { user: null } }) },
    },
  };
});

import { useServiceOrders } from "../use-service-orders";
import { useServiceOrders as viaBarrel } from "@/features/service-orders";

function novaOs(osNumber: string) {
  return {
    osNumber,
    date: "2026-12-26",
    deliveryDate: "",
    clientName: "Cliente",
    clientCompany: "",
    clientPhone: "",
    clientEmail: "",
    productName: "Caneca",
    productSku: "",
    productMaterial: "",
    productColors: "",
    technique: "Laser Fiber",
    areaName: "",
    areaWidth: "",
    areaHeight: "",
    areaShape: "",
    artColors: "",
    artDpi: "",
    artFile: "",
    artFileDataUrl: "",
    quantity: "10",
    observations: "",
    mockupImageUrl: "",
    identificacaoCaixa: "",
    materialEvento: false,
    aprovarPrimeiraPeca: false,
    qtdCompra: "",
    qtdLiberada: "",
    fazParteKit: false,
    gravacaoDetalhe: "",
  };
}

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

beforeEach(() => {
  queryClient.clear();
  estado.orgAtiva = "org-a";
  estado.linhas = [];
  estado.inserts = [];
  estado.falharInsert = false;
  estado.erroSelect = null;
});

describe("useServiceOrders — O.S. presa à organização ativa", () => {
  it("o insert carrega a organização ativa e a O.S. aparece para a equipe", async () => {
    const { result } = renderHook(() => useServiceOrders({ fetchAll: true }), { wrapper });

    await result.current.addOrder(novaOs("OS-A-0001"));

    expect(estado.inserts).toHaveLength(1);
    expect(estado.inserts[0].organization_id).toBe("org-a");
    expect(estado.inserts[0].user_id).toBe("user-1");

    await waitFor(() => expect(result.current.orders).toHaveLength(1));
    expect(result.current.orders[0].osNumber).toBe("OS-A-0001");
  });

  it("não cria O.S. sem organização ativa", async () => {
    estado.orgAtiva = null;
    const { result } = renderHook(() => useServiceOrders({ fetchAll: true }), { wrapper });

    await expect(result.current.addOrder(novaOs("OS-A-0002"))).rejects.toThrow(
      /organização antes de criar a OS/i,
    );
    expect(estado.inserts).toHaveLength(0);
  });

  it("a leitura usa a organização ativa e não mostra O.S. de outro time ao usuário sem acesso", async () => {
    estado.linhas = [
      { id: "os-a", organization_id: "org-a", status: "aberta" },
      { id: "os-b", organization_id: "org-b", status: "aberta" },
      { id: "orfa", organization_id: null, status: "aberta" },
    ];
    const { result } = renderHook(() => viaBarrel({ fetchAll: true }), { wrapper });

    await waitFor(() => expect(result.current.orders).toHaveLength(1));
    expect(result.current.orders.map((o) => o.id)).toEqual(["os-a"]);
  });

  it("O.S. arquivada sai da lista e do total", async () => {
    estado.linhas = [
      { id: "os-ativa", organization_id: "org-a", status: "aberta" },
      {
        id: "os-arquivada",
        organization_id: "org-a",
        status: "aberta",
        deleted_at: "2026-12-28T12:00:00Z",
      },
    ];
    const { result } = renderHook(() => useServiceOrders({ fetchAll: true }), { wrapper });

    await waitFor(() => expect(result.current.orders).toHaveLength(1));
    expect(result.current.orders[0].id).toBe("os-ativa");
    expect(result.current.total).toBe(1);
  });

  it("a O.S. criada por um integrante aparece para outro da mesma equipe", async () => {
    estado.linhas = [
      {
        id: "os-equipe",
        organization_id: "org-a",
        user_id: "colega-1",
        os_number: "OS-EQUIPE-0001",
        status: "aberta",
      },
    ];
    const { result } = renderHook(() => useServiceOrders({ fetchAll: true }), { wrapper });

    await waitFor(() => expect(result.current.orders).toHaveLength(1));
    expect(result.current.orders[0].osNumber).toBe("OS-EQUIPE-0001");
  });
});
