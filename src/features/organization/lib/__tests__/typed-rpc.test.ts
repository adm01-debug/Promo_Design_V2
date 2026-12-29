import { afterEach, describe, expect, it, vi } from "vitest";
import { typedRpc } from "../typed-rpc";

describe("typedRpc", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("chama o banco com o cliente real, sem perder o `this`", async () => {
    const fetchFalso = vi.fn(async () => new Response("[]", { status: 200 }));
    vi.stubGlobal("fetch", fetchFalso);
    const { data, error } = await typedRpc<unknown[]>("listar_arquivados", { _tabela: "clients" });
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });
});
