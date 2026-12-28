import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  rpc: vi.fn(),
  papeis: ["owner"] as string[],
  sucesso: vi.fn(),
  erro: vi.fn(),
}));
vi.mock("../../lib/typed-rpc", () => ({ typedRpc: m.rpc }));
vi.mock("sonner", () => ({ toast: { success: m.sucesso, error: m.erro } }));
vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ user: { id: "eu" } }) }));
vi.mock("@/hooks/use-organization", () => ({
  useOrganizations: () => ({
    currentOrgId: "org",
    can: (papeis: string[]) => papeis.some((p) => m.papeis.includes(p)),
  }),
}));

import ArquivadosPage from "../ArquivadosPage";

const item = (id: string, nome: string, arquivado_por = "outra") => ({
  id,
  nome,
  arquivado_em: "2026-12-27T18:00:00Z",
  arquivado_por,
});

function abre() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <ArquivadosPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("ArquivadosPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/");
    m.papeis = ["owner"];
  });

  it("lista os arquivados e devolve um deles", async () => {
    const user = userEvent.setup();
    let lista = [item("r1", "Caneca azul", "eu"), item("r2", "Boné")];
    m.rpc.mockImplementation(async (fn: string, args: { _id?: string }) => {
      if (fn === "listar_arquivados") return { data: lista, error: null };
      lista = lista.filter((i) => i.id !== args._id);
      return { data: true, error: null };
    });
    abre();

    expect(await screen.findByText("Caneca azul")).toBeInTheDocument();
    expect(screen.getByText(/por você/)).toBeInTheDocument();
    expect(m.rpc).toHaveBeenCalledWith("listar_arquivados", {
      _organization_id: "org",
      _tabela: "mockup_drafts",
    });

    await user.click(screen.getByRole("button", { name: "Devolver Caneca azul" }));
    expect(m.rpc).toHaveBeenCalledWith("restaurar_arquivado", {
      _tabela: "mockup_drafts",
      _id: "r1",
    });
    await waitFor(() => expect(screen.queryByText("Caneca azul")).toBeNull());
    expect(screen.getByText("Boné")).toBeInTheDocument();
    expect(m.sucesso).toHaveBeenCalled();
  });

  it("explica quando já existe um ativo com o mesmo nome", async () => {
    const user = userEvent.setup();
    m.rpc.mockImplementation(async (fn: string) =>
      fn === "listar_arquivados"
        ? { data: [item("r1", "Boné")], error: null }
        : { data: null, error: { message: "ja existe um registro ativo com esse nome" } },
    );
    abre();
    await user.click(await screen.findByRole("button", { name: "Devolver Boné" }));
    await waitFor(() =>
      expect(m.erro).toHaveBeenCalledWith(
        "Já existe um item ativo com esse nome. Mude o nome dele antes de devolver este.",
      ),
    );
  });

  it("mostra erro com nova tentativa quando a lista falha", async () => {
    m.rpc.mockResolvedValue({ data: null, error: { message: "falhou" } });
    abre();
    expect(await screen.findByText("Não foi possível carregar os arquivados")).toBeInTheDocument();
  });

  it("não consulta nem mostra a lista para quem não é dono nem administrador", () => {
    m.papeis = ["designer"];
    abre();
    expect(
      screen.getByText("Só o dono e os administradores veem os arquivados"),
    ).toBeInTheDocument();
    expect(m.rpc).not.toHaveBeenCalled();
  });
});
