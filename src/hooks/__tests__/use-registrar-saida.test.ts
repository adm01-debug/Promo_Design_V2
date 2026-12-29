import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useRegistrarSaida } from "../use-registrar-saida";

const h = vi.hoisted(() => ({ rpc: vi.fn(), erro: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: h.rpc } }));
vi.mock("@/hooks/use-organization", () => ({
  useOrganizations: () => ({ currentOrgId: "org-1" }),
}));
vi.mock("@/lib/error-logger", () => ({ ErrorLogger: { error: vi.fn() } }));
vi.mock("sonner", () => ({ toast: { error: h.erro } }));

describe("useRegistrarSaida", () => {
  beforeEach(() => vi.clearAllMocks());

  it("registra o que saiu e libera", async () => {
    h.rpc.mockResolvedValueOnce({ error: null });
    const { result } = renderHook(() => useRegistrarSaida());
    const ok = await result.current({ tipo: "os_pdf", registro: "os-1", detalhe: "OS-10" });
    expect(ok).toBe(true);
    expect(h.rpc).toHaveBeenCalledWith("registrar_saida", {
      _tipo: "os_pdf",
      _organizacao: "org-1",
      _registro: "os-1",
      _detalhe: "OS-10",
    });
  });

  it("sem registro, nao libera e avisa", async () => {
    h.rpc.mockResolvedValueOnce({ error: { message: "fora do ar" } });
    const { result } = renderHook(() => useRegistrarSaida());
    expect(await result.current({ tipo: "mockup" })).toBe(false);
    expect(h.erro).toHaveBeenCalledOnce();
  });
});
