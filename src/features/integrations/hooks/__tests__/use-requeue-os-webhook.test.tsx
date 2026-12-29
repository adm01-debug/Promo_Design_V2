import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { useRequeueOsWebhook } from "../use-requeue-os-webhook";

const h = vi.hoisted(() => ({ rpc: vi.fn(), sucesso: vi.fn(), erro: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: h.rpc } }));
vi.mock("sonner", () => ({ toast: { success: h.sucesso, error: h.erro } }));

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

async function reenviar(resposta: { data: unknown; error: unknown }) {
  h.rpc.mockResolvedValueOnce(resposta);
  const { result } = renderHook(() => useRequeueOsWebhook(), { wrapper });
  act(() => result.current.mutate("evento-1"));
  await waitFor(() => expect(result.current.isIdle || result.current.isPending).toBe(false));
}

describe("useRequeueOsWebhook", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reenvia pela funcao do banco e avisa", async () => {
    await reenviar({ data: { ok: true, event_id: "evento-1", status: "dead" }, error: null });
    expect(h.rpc).toHaveBeenCalledWith("requeue_os_webhook", { _event_id: "evento-1" });
    expect(h.sucesso).toHaveBeenCalledWith("Evento reenviado", expect.anything());
  });

  it("diz por que nao ha o que reenviar", async () => {
    await reenviar({ data: null, error: new Error("ERR_SEM_DESTINO") });
    expect(h.erro).toHaveBeenCalledWith(expect.any(String), {
      description: expect.stringContaining("quando fica pronta ou entregue"),
    });
  });
});
