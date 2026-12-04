import { describe, it, expect } from "vitest";
import { aggregateAiUsage } from "@/features/dashboard/lib/ai-usage-aggregate";

const row = (over: Partial<Parameters<typeof aggregateAiUsage>[0][number]> = {}) => ({
  feature_name: "chat",
  model_name: "gpt",
  tokens_in: 10,
  tokens_out: 5,
  cost_estimate: 0.01,
  created_at: "2026-12-01T10:00:00.000Z",
  ...over,
});

describe("aggregateAiUsage", () => {
  it("soma todas as linhas, inclusive além do primeiro lote de 1000", () => {
    const rows = Array.from({ length: 2500 }, () => row());
    const out = aggregateAiUsage(rows);
    expect(out.totalCalls).toBe(2500);
    expect(out.totalCost).toBeCloseTo(25);
    expect(out.byFeature[0].calls).toBe(2500);
  });

  it("agrupa a série diária em ordem cronológica", () => {
    const out = aggregateAiUsage([
      row({ created_at: "2026-12-03T10:00:00.000Z" }),
      row({ created_at: "2026-12-01T10:00:00.000Z" }),
    ]);
    expect(out.daily.map((d) => d.day)).toEqual(["2026-12-01", "2026-12-03"]);
    expect(out.activeDays).toBe(2);
  });

  it("usa rótulos padrão e ignora nulos nos tokens", () => {
    const out = aggregateAiUsage([
      row({ feature_name: null, model_name: null, tokens_in: null, tokens_out: null }),
    ]);
    expect(out.byFeature[0].feature).toBe("outros");
    expect(out.byModel[0].model).toBe("desconhecido");
    expect(out.tokensPerCall).toBe(0);
  });
});
