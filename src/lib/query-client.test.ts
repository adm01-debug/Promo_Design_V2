import { describe, expect, it, vi, afterEach } from "vitest";
import { onlineManager } from "@tanstack/react-query";

import { criarQueryClient } from "./query-client";

/** Sem internet a gravação ficava pausada e era enviada sozinha quando a conexão voltava. */

const erro = vi.fn();
vi.mock("sonner", () => ({ toast: { error: (...a: unknown[]) => erro(...a) } }));

const semInternet = () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  onlineManager.setOnline(false);
};

const gravar = (opcoes: {
  mutationFn: () => Promise<unknown>;
  meta?: { avisarSemConexao: boolean };
}) => {
  const cliente = criarQueryClient();
  return cliente.getMutationCache().build(cliente, opcoes).execute(undefined);
};

describe("gravar sem internet", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    onlineManager.setOnline(true);
    erro.mockReset();
  });

  it("falha na hora, avisa e não reenvia quando a conexão volta", async () => {
    semInternet();
    const enviar = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(gravar({ mutationFn: enviar, meta: { avisarSemConexao: true } })).rejects.toThrow(
      "Failed to fetch",
    );
    onlineManager.setOnline(true);
    await new Promise((r) => setTimeout(r, 20));
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(erro).toHaveBeenCalledWith("Sem conexão. Nada foi salvo.", { id: "sem-conexao" });
  });

  it("não repete o aviso quando quem chamou já mostra o erro", async () => {
    semInternet();
    await expect(gravar({ mutationFn: () => Promise.reject(new Error("x")) })).rejects.toThrow();
    expect(erro).not.toHaveBeenCalled();
  });

  it("com internet, o erro fica por conta de quem chamou", async () => {
    await expect(
      gravar({
        mutationFn: () => Promise.reject(new Error("x")),
        meta: { avisarSemConexao: true },
      }),
    ).rejects.toThrow();
    expect(erro).not.toHaveBeenCalled();
  });
});
