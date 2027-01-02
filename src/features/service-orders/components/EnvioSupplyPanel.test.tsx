import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import EnvioSupplyPanel from "./EnvioSupplyPanel";
import { resumoEnvio, rotuloFalta } from "../lib/envio-supply";

const mocks = vi.hoisted(() => ({
  state: {
    data: null as Record<string, unknown> | null,
    isLoading: false,
    isError: false,
    error: null as unknown,
  },
  mutate: vi.fn(),
  pendente: false,
}));

vi.mock("../hooks/use-envio-supply", () => ({
  useEnvioSupply: () => mocks.state,
  useReenviarSupply: () => ({ mutate: mocks.mutate, isPending: mocks.pendente }),
}));

const base = {
  os_id: "os-1",
  externa: true,
  faltas: [] as string[],
  event_id: "ev-1",
  status: "delivered",
  attempts: 1,
  last_error: null,
  delivered_at: "2026-12-01T10:00:00.000Z",
  next_attempt_at: null,
  created_at: "2026-12-01T10:00:00.000Z",
};

describe("EnvioSupplyPanel", () => {
  beforeEach(() => {
    mocks.state.data = { ...base };
    mocks.state.isLoading = false;
    mocks.state.isError = false;
    mocks.state.error = null;
    mocks.mutate.mockReset();
    mocks.pendente = false;
  });

  it("mostra loading", () => {
    mocks.state.isLoading = true;
    render(<EnvioSupplyPanel serviceOrderId="os-1" execucao="externa" />);
    expect(screen.getByRole("status")).toHaveTextContent("Carregando o envio ao Supply");
  });

  it("mostra erro", () => {
    mocks.state.isError = true;
    render(<EnvioSupplyPanel serviceOrderId="os-1" execucao="externa" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar");
  });

  it("O.S. interna: explica que vai para o Fast e nao oferece reenvio", () => {
    mocks.state.data = { ...base, externa: false, status: null, faltas: [] };
    render(<EnvioSupplyPanel serviceOrderId="os-1" execucao="interna" />);
    expect(screen.getByText(/execução interna/)).toBeInTheDocument();
    expect(screen.queryByText("Reenviar ao Supply")).not.toBeInTheDocument();
  });

  it("externa entregue: mostra situacao e data, sem botao", () => {
    render(<EnvioSupplyPanel serviceOrderId="os-1" execucao="externa" />);
    expect(screen.getByText("Entregue ao Supply")).toBeInTheDocument();
    expect(screen.queryByText("Reenviar ao Supply")).not.toBeInTheDocument();
  });

  it("externa com faltas: lista o que falta, sem botao de reenvio", () => {
    mocks.state.data = {
      ...base,
      status: "skipped",
      attempts: 0,
      faltas: ["mockup", "cores_da_arte"],
      last_error: "falta para o Supply: mockup, cores_da_arte",
    };
    render(<EnvioSupplyPanel serviceOrderId="os-1" execucao="externa" />);
    expect(screen.getByText("Não enviada: falta preencher")).toBeInTheDocument();
    expect(screen.getByText(rotuloFalta("mockup"))).toBeInTheDocument();
    expect(screen.getByText(rotuloFalta("cores_da_arte"))).toBeInTheDocument();
    expect(screen.queryByText("Reenviar ao Supply")).not.toBeInTheDocument();
  });

  it("recusada pelo Supply: mostra o motivo e reenvia pelo event_id", () => {
    mocks.state.data = {
      ...base,
      status: "skipped",
      faltas: [],
      last_error: "supply eventos-inbox 422: x",
    };
    render(<EnvioSupplyPanel serviceOrderId="os-1" execucao="externa" />);
    expect(screen.getByText("supply eventos-inbox 422: x")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Reenviar ao Supply"));
    expect(mocks.mutate.mock.calls[0][0]).toBe("ev-1");
  });

  it("O.S. cancelada ou excluida: nao oferece reenvio", () => {
    mocks.state.data = {
      ...base,
      status: "skipped",
      faltas: [],
      apta: false,
      last_error: "O.S. cancelada",
    };
    render(<EnvioSupplyPanel serviceOrderId="os-1" execucao="externa" />);
    expect(screen.getByText("O.S. cancelada")).toBeInTheDocument();
    expect(screen.queryByText("Reenviar ao Supply")).not.toBeInTheDocument();
  });

  it("falha: diz que sera tentado de novo, mostra o erro e permite reenviar", () => {
    mocks.state.data = {
      ...base,
      status: "failed",
      delivered_at: null,
      attempts: 3,
      last_error: "500",
    };
    render(<EnvioSupplyPanel serviceOrderId="os-1" execucao="externa" />);
    expect(screen.getByText("Falha no envio; será tentado de novo")).toBeInTheDocument();
    expect(screen.getByText("500")).toBeInTheDocument();
    expect(screen.getByText("Reenviar ao Supply")).toBeInTheDocument();
  });
});

describe("resumoEnvio", () => {
  it("tentativas esgotadas nao promete nova tentativa; codigo desconhecido aparece cru", () => {
    expect(resumoEnvio({ status: "dead", faltas: [] }).statusTexto).toBe(
      "Falha no envio; tentativas esgotadas",
    );
    expect(rotuloFalta("codigo_novo")).toBe("codigo_novo");
    expect(resumoEnvio({ status: "pending", faltas: ["os_number"] })).toMatchObject({
      statusTexto: "Na fila do Supply",
      podeReenviar: false,
    });
  });
});
