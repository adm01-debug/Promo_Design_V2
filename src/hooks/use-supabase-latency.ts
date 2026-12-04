import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface SupabaseLatency {
  /** Ultima latencia medida em ms, ou `null` enquanto nao houver medida. */
  latencyMs: number | null;
  /** True quando a ultima medida passou do limite tolerado. */
  degraded: boolean;
}

/** Acima disso a conexao com o Supabase e considerada degradada. */
export const SUPABASE_LATENCY_THRESHOLD_MS = 1500;
const PROBE_INTERVAL_MS = 60_000;

async function measureOnce(): Promise<number | null> {
  const startedAt = performance.now();
  const { error } = await supabase.auth.getSession();
  if (error) return null;
  return Math.round(performance.now() - startedAt);
}

/**
 * Mede periodicamente a latencia real ate o Supabase. `navigator.onLine` so diz
 * se existe rede local — nao se o backend responde.
 */
export function useSupabaseLatency(enabled = true): SupabaseLatency {
  const [latencyMs, setLatencyMs] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    const probe = async () => {
      const value = await measureOnce();
      if (!cancelled && value !== null) setLatencyMs(value);
    };

    void probe();
    const timer = window.setInterval(() => void probe(), PROBE_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [enabled]);

  return {
    latencyMs,
    degraded: latencyMs !== null && latencyMs > SUPABASE_LATENCY_THRESHOLD_MS,
  };
}
