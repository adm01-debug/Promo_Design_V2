import { describe, expect, it } from "vitest";
import { avaliar, percentil, resolverBase, resumir } from "./load-test.mjs";

const LIMITES = { maxErrorRate: 0.01, maxP95Ms: 5000 };

/** Requisicao simulada, no formato que `stressTest` monta. */
function req(duration, status, ok = status < 400) {
  return { duration, status, ok };
}

describe("load-test: resolverBase", () => {
  it("sem SUPABASE_URL aponta para o Supabase local", () => {
    const r = resolverBase({});
    expect(r.base).toBe("http://localhost:54321/functions/v1");
    expect(r.local).toBe(true);
  });

  it("normaliza a barra final da URL", () => {
    const r = resolverBase({ SUPABASE_URL: "http://localhost:54321/" });
    expect(r.base).toBe("http://localhost:54321/functions/v1");
    expect(r.local).toBe(true);
  });

  it("marca host remoto como nao local (dispara a guarda de producao)", () => {
    const r = resolverBase({ SUPABASE_URL: "https://abc.supabase.co" });
    expect(r.host).toBe("abc.supabase.co");
    expect(r.local).toBe(false);
  });

  it("recusa URL invalida em vez de gerar request para lugar nenhum", () => {
    expect(() => resolverBase({ SUPABASE_URL: "nao-e-url" })).toThrow(/nao e uma URL valida/);
  });
});

describe("load-test: percentil", () => {
  it("lista vazia devolve 0", () => {
    expect(percentil([], 95)).toBe(0);
  });

  it("p50 e p95 de 1..100", () => {
    const v = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(percentil(v, 50)).toBe(50);
    expect(percentil(v, 95)).toBe(95);
    expect(percentil(v, 100)).toBe(100);
  });

  it("nao depende da ordem de entrada", () => {
    expect(percentil([30, 10, 20], 50)).toBe(20);
  });
});

describe("load-test: resumir", () => {
  it("lista vazia nao produz NaN", () => {
    const r = resumir([]);
    expect(r.total).toBe(0);
    expect(r.taxaErro).toBe(0);
    expect(r.p95).toBe(0);
  });

  it("conta acertos, falhas e status", () => {
    const r = resumir([req(100, 200), req(200, 500), req(300, 200)]);
    expect(r.total).toBe(3);
    expect(r.sucesso).toBe(2);
    expect(r.falha).toBe(1);
    expect(r.statusCodes).toEqual({ 200: 2, 500: 1 });
    expect(r.taxaErro).toBeCloseTo(1 / 3);
    expect(r.max).toBe(300);
    expect(r.min).toBe(100);
  });
});

describe("load-test: avaliar", () => {
  it("aprovacao limpa nao gera problema", () => {
    expect(avaliar(resumir([req(10, 200)]), LIMITES)).toEqual([]);
  });

  it("reprova quando nenhuma requisicao rodou", () => {
    expect(avaliar(resumir([]), LIMITES)).toContain("nenhuma requisicao executada");
  });

  it("reprova taxa de erro acima do limite", () => {
    const problemas = avaliar(resumir([req(10, 200), req(10, 500)]), LIMITES);
    expect(problemas.join(" ")).toMatch(/taxa de erro 50\.00% acima do limite 1\.00%/);
  });

  it("reprova p95 acima do limite", () => {
    const resultados = Array.from({ length: 100 }, (_, i) => req(i * 100, 200));
    const problemas = avaliar(resumir(resultados), LIMITES);
    expect(problemas.join(" ")).toMatch(/p95 9400ms acima do limite 5000ms/);
  });

  it("exatamente no limite ainda aprova", () => {
    expect(avaliar(resumir([req(5000, 200)]), LIMITES)).toEqual([]);
  });
});
