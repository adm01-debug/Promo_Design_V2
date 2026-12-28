import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/**
 * Notificacoes criadas no mesmo instante sumiam da caixa ao rolar
 * (achado "Estado e dados" da auditoria de front de 26/12/2026).
 *
 * A pagina seguinte era pedida com `created_at < cursor` usando so o
 * `created_at` da ultima linha. Quando duas notificacoes tinham o mesmo
 * timestamp, a segunda nunca era devolvida: ficava no vazio entre uma pagina
 * e a outra. O teste amarra o cursor composto (created_at + id).
 */

const PAGE_SIZE = 20;
const criadas: Array<{ created_at: string; id: string }> = [];
let filtroPedido: string | null = null;

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "user-1" }, session: null, loading: false }),
}));

vi.mock("@/hooks/use-visibility-polling", () => ({
  useVisibilityPolling: () => {},
}));

function linha(i: number, created_at: string) {
  return {
    id: `00000000-0000-0000-0000-0000000000${String(i).padStart(2, "0")}`,
    user_id: "user-1",
    os_id: null,
    os_number: `OS-${i}`,
    product_name: "",
    old_status: null,
    new_status: "aberta",
    event_type: "status_change",
    read: false,
    created_at,
  };
}

vi.mock("@/integrations/supabase/client", () => {
  function consulta() {
    const builder: Record<string, unknown> = {
      select: () => builder,
      order: () => builder,
      limit: () => builder,
      lt: () => builder,
      eq: () => builder,
      is: () => builder,
      or: (expr: string) => {
        filtroPedido = expr;
        return builder;
      },
      update: () => builder,
      in: () => builder,
      then: (ok: (v: unknown) => unknown) =>
        Promise.resolve({ data: criadas, error: null, count: 0 }).then(ok),
    };
    return builder;
  }
  return {
    supabase: { from: () => consulta() },
  };
});

import { useNotifications } from "../use-notifications";

function Envolver({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe("useNotifications — cursor da paginacao", () => {
  beforeEach(() => {
    filtroPedido = null;
    criadas.length = 0;
  });

  it("pede a pagina seguinte com created_at E id, para nao pular notificacao do mesmo instante", async () => {
    const mesmoInstante = "2026-12-28T12:00:00.000Z";
    for (let i = 1; i <= PAGE_SIZE; i++) criadas.push(linha(i, mesmoInstante));

    const { result } = renderHook(() => useNotifications(), { wrapper: Envolver });
    await waitFor(() => expect(result.current.hasNextPage).toBe(true));

    await result.current.fetchNextPage();
    await waitFor(() => expect(filtroPedido).not.toBeNull());

    // Sem o id o filtro seria so `created_at.lt.<data>` e as outras 19
    // notificacoes do mesmo instante seriam puladas.
    expect(filtroPedido).toContain(`created_at.lt.${mesmoInstante}`);
    expect(filtroPedido).toContain(`created_at.eq.${mesmoInstante}`);
    expect(filtroPedido).toContain("id.lt.");
  });
});
