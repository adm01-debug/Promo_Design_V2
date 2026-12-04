import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useSupabaseLatency, SUPABASE_LATENCY_THRESHOLD_MS } from "../use-supabase-latency";

const getSession = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getSession: () => getSession() } },
}));

describe("useSupabaseLatency", () => {
  beforeEach(() => {
    getSession.mockReset();
    getSession.mockResolvedValue({ error: null });
  });

  it("mede a latencia do Supabase", async () => {
    const { result } = renderHook(() => useSupabaseLatency(true));
    await waitFor(() => expect(result.current.latencyMs).not.toBeNull());
    expect(typeof result.current.latencyMs).toBe("number");
  });

  it("nao mede quando desabilitado", async () => {
    const { result } = renderHook(() => useSupabaseLatency(false));
    expect(result.current.latencyMs).toBeNull();
    expect(getSession).not.toHaveBeenCalled();
  });

  it("marca como degradado acima do limite", async () => {
    getSession.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, SUPABASE_LATENCY_THRESHOLD_MS + 50));
      return { error: null };
    });
    const { result } = renderHook(() => useSupabaseLatency(true));
    await waitFor(() => expect(result.current.degraded).toBe(true), { timeout: 5000 });
  });
});
