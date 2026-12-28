import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/**
 * OS alteradas enquanto a rede ou o banco falhavam sumiam do painel
 * (achado "Estado e dados" da auditoria de front de 26/12/2026).
 *
 * O marcador da consulta (`lastCheckRef`) avancava ANTES do select e o
 * resultado de erro era descartado. Quem mudava de estagio naquela janela
 * nunca mais aparecia como atualizado e o aviso nao era mostrado.
 */

let capturado: (() => Promise<void>) | null = null;
const respostas: Array<{ data: unknown; error: unknown }> = [];
const filtros: Array<[string, unknown]> = [];

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "u1" }, session: null, loading: false }),
}));

vi.mock("@/hooks/use-visibility-polling", () => ({
  useVisibilityPolling: (fn: () => Promise<void>) => {
    capturado = fn;
  },
}));

vi.mock("sonner", () => ({ toast: () => {} }));

vi.mock("@/lib/error-logger", () => ({
  ErrorLogger: { warn: () => {}, error: () => {}, info: () => {} },
}));

vi.mock("@/integrations/supabase/client", () => {
  function consulta() {
    const b: Record<string, unknown> = {
      select: () => b,
      gt: (coluna: string, valor: unknown) => {
        filtros.push([coluna, valor]);
        return b;
      },
      then: (ok: (v: unknown) => unknown) =>
        Promise.resolve(respostas.shift() ?? { data: [], error: null }).then(ok),
    };
    return b;
  }
  return { supabase: { from: () => consulta() } };
});

import { useServiceOrderRealtime } from "../use-service-order-realtime";

function Envolver({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe("useServiceOrderRealtime — marcador da consulta", () => {
  beforeEach(() => {
    capturado = null;
    filtros.length = 0;
    respostas.length = 0;
  });

  it("mantem o marcador quando a consulta falha, para nao perder a janela", async () => {
    renderHook(() => useServiceOrderRealtime(), { wrapper: Envolver });

    // 1a rodada: falha. O marcador nao pode andar.
    respostas.push({ data: null, error: { message: "rede caiu" } });
    await act(async () => {
      await capturado!();
    });
    const primeiroSince = filtros[0][1] as string;

    // 2a rodada: sucesso com uma OS alterada.
    respostas.push({
      data: [{ os_number: "OS-1", product_name: "Caneca", status: "em_producao" }],
      error: null,
    });
    await act(async () => {
      await capturado!();
    });

    // A segunda consulta tem de comecar ANTES da janela que falhou.
    expect(filtros[1][1]).toBe(primeiroSince);
  });
});
