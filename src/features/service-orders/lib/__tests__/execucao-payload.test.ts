import { describe, expect, it } from "vitest";
import { execucaoPayload } from "../execucao-payload";

/**
 * Esta regra ja derrubou a criacao de OS em producao: o INSERT mandava
 * `execucao: null` sempre, e enquanto a coluna nao existe o PostgREST recusa a
 * linha inteira (`PGRST204`). Os testes abaixo travam o comportamento que
 * impede isso de voltar.
 */
describe("execucaoPayload", () => {
  it("sem valor, nao manda a chave (coluna pode nao existir ainda)", () => {
    expect(execucaoPayload(undefined)).toEqual({});
    expect(execucaoPayload(null)).toEqual({});
  });

  it("nao envia chave com null: o PostgREST recusaria a OS inteira", () => {
    const p = execucaoPayload(null) as Record<string, unknown>;
    expect("execucao" in p).toBe(false);
  });

  it("com valor, manda o valor", () => {
    expect(execucaoPayload("interna")).toEqual({ execucao: "interna" });
    expect(execucaoPayload("externa")).toEqual({ execucao: "externa" });
  });

  it("string vazia nao vira campo (form limpo nao e informacao)", () => {
    const p = execucaoPayload("" as never) as Record<string, unknown>;
    expect("execucao" in p).toBe(false);
  });
});
