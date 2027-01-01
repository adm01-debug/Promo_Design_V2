import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";

import ServiceOrder from "../ServiceOrder";

/**
 * Trocar o `?edit=` com uma OS aberta mantinha os dados da anterior na tela, e salvar
 * gravava por cima da nova. A notificação troca de OS assim, sem recarregar a página.
 */

const ordem = (id: string, clientName: string) => ({
  id,
  osNumber: `OS-${id}`,
  date: "2026-12-31",
  clientName,
  productName: "Caneca",
  technique: "Laser",
  quantity: "10",
  artFileDataUrl: "",
  status: "aberta",
});
const ordens = { a: ordem("a", "Ana"), b: ordem("b", "Bruno") };
const updateOrder = vi.fn(async (_id: string, _patch: Record<string, unknown>) => {});
const updateStatus = vi.fn(async () => {});
const addOrder = vi.fn(async () => ({ id: "n" }));

vi.mock("@/features/service-orders", async () => ({
  useServiceOrders: () => ({
    getOrder: (id: string) => ordens[id as "a" | "b"],
    addOrder,
    updateOrder,
    updateStatus,
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  SectionTitle: () => null,
  ArtUploadField: () => null,
  PdfPreviewDialog: () => null,
  generateOsNumber: () => "OS-nova",
  getLogoDataUrl: async () => "",
  validateForm: () => ({}),
  TECHNIQUES: [],
  EXECUCAO_LABELS: {},
}));
vi.mock("@/features/service-orders/components/ServiceOrderTopBar", () => ({
  default: ({ onSave }: { onSave: () => void }) => <button onClick={onSave}>salvarTopo</button>,
}));
vi.mock("@/features/service-orders/components/AssetVersionUpdateBanner", () => ({
  default: () => null,
}));
vi.mock("@/features/service-orders/components/StatusHistoryPanel", () => ({
  default: () => null,
}));
vi.mock("@/features/dam", () => ({ AssetPicker: () => null, downloadAssetAsFile: vi.fn() }));
vi.mock("@/features/catalog", () => ({ ProductPicker: () => null }));
vi.mock("@/hooks/use-registrar-saida", () => ({ useRegistrarSaida: () => vi.fn() }));
vi.mock("@/hooks/use-file-upload", () => ({
  useFileUpload: () => ({ uploadFile: vi.fn() }),
  artStoragePathFromValue: () => null,
  resolveArtSignedUrl: async () => null,
  isInlineArt: () => false,
}));

/** Faz o papel da notificação: navega por código, sem link. */
const Notificacao = () => {
  const navigate = useNavigate();
  return (
    <>
      <button onClick={() => navigate("/mockup/service-order?edit=b")}>avisoB</button>
      <button onClick={() => navigate(-1)}>voltar</button>
    </>
  );
};

const abrir = (endereco = "/mockup/service-order?edit=a") =>
  render(
    <MemoryRouter initialEntries={[endereco]}>
      <Notificacao />
      <ServiceOrder />
    </MemoryRouter>,
  );

const contato = () => screen.getByRole("textbox", { name: /Nome do contato/ }) as HTMLInputElement;
// Com a janela aberta o resto da tela fica fora da árvore de acessibilidade.
const avisar = () => fireEvent.click(screen.getByText("avisoB"));
const salvar = () => fireEvent.click(screen.getByRole("button", { name: "salvarTopo" }));

describe("trocar de OS com outra aberta", () => {
  beforeEach(() => {
    addOrder.mockClear();
    updateOrder.mockClear();
    updateStatus.mockClear();
    updateStatus.mockResolvedValue(undefined);
  });

  it("mostra a OS pedida e salva nela", async () => {
    abrir();
    expect(contato().value).toBe("Ana");
    avisar();
    await waitFor(() => expect(contato().value).toBe("Bruno"));
    salvar();
    await waitFor(() => expect(updateOrder).toHaveBeenCalled());
    expect(updateOrder.mock.calls[0]).toMatchObject(["b", { clientName: "Bruno" }]);
    // E058: a situacao vai pelo seletor, nao pelo Salvar.
    expect(updateOrder.mock.calls[0][1]).not.toHaveProperty("status");
  });

  it("com alteração não salva, pergunta; continuar editando fica na primeira", async () => {
    abrir();
    fireEvent.change(contato(), { target: { value: "Ana Maria" } });
    avisar();
    fireEvent.click(await screen.findByRole("button", { name: "Continuar editando" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(contato().value).toBe("Ana Maria");
    salvar();
    await waitFor(() => expect(updateOrder).toHaveBeenCalled());
    expect(updateOrder.mock.calls[0]).toMatchObject(["a", { clientName: "Ana Maria" }]);
  });

  it("descartar abre a segunda com os dados dela", async () => {
    abrir();
    fireEvent.change(contato(), { target: { value: "Ana Maria" } });
    avisar();
    fireEvent.click(await screen.findByRole("button", { name: "Descartar" }));
    await waitFor(() => expect(contato().value).toBe("Bruno"));
  });

  it("salvar uma OS nova continua no mesmo formulário e passa a atualizar ela", async () => {
    abrir("/mockup/service-order");
    fireEvent.change(contato(), { target: { value: "Carla" } });
    salvar();
    await waitFor(() => expect(addOrder).toHaveBeenCalled());
    await waitFor(() => expect(contato().value).toBe("Carla"));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    // O botão ignora cliques enquanto o primeiro salvamento não termina.
    await waitFor(() => {
      salvar();
      expect(updateOrder).toHaveBeenCalled();
    });
    expect(updateOrder.mock.calls[0]).toMatchObject(["n", { clientName: "Carla" }]);
  });

  it("voltar para a OS recém-criada mostra os dados dela, não os da outra", async () => {
    // A lista passa a ter a OS criada, como acontece no sistema.
    addOrder.mockImplementationOnce(async () => {
      Object.assign(ordens, { n: ordem("n", "Carla") });
      return { id: "n" };
    });
    abrir("/mockup/service-order");
    fireEvent.change(contato(), { target: { value: "Carla" } });
    salvar();
    await waitFor(() => expect(addOrder).toHaveBeenCalled());
    await waitFor(() => expect(contato().value).toBe("Carla"));
    avisar();
    await waitFor(() => expect(contato().value).toBe("Bruno"));
    fireEvent.click(screen.getByText("voltar"));
    await waitFor(() => expect(contato().value).toBe("Carla"));
    salvar();
    await waitFor(() => expect(updateOrder).toHaveBeenCalled());
    expect(updateOrder.mock.calls[0]).toMatchObject(["n", { clientName: "Carla" }]);
  });

  it("salvamento que termina depois da troca não tira a pessoa da outra OS", async () => {
    let concluir: (v: { id: string }) => void = () => {};
    addOrder.mockImplementationOnce(() => new Promise((r) => (concluir = r)));
    abrir("/mockup/service-order");
    fireEvent.change(contato(), { target: { value: "Carla" } });
    salvar();
    await waitFor(() => expect(addOrder).toHaveBeenCalled());
    avisar();
    fireEvent.click(await screen.findByRole("button", { name: "Descartar" }));
    await waitFor(() => expect(contato().value).toBe("Bruno"));
    await act(async () => concluir({ id: "n" }));
    salvar();
    await waitFor(() => expect(updateOrder).toHaveBeenCalled());
    expect(updateOrder.mock.calls[0]).toMatchObject(["b", { clientName: "Bruno" }]);
  });

  it("salvamento que termina com a pergunta aberta vai para a OS pedida, sem cruzar", async () => {
    let concluir: (v: { id: string }) => void = () => {};
    addOrder.mockImplementationOnce(() => new Promise((r) => (concluir = r)));
    abrir("/mockup/service-order");
    fireEvent.change(contato(), { target: { value: "Carla" } });
    salvar();
    await waitFor(() => expect(addOrder).toHaveBeenCalled());
    avisar();
    await screen.findByRole("alertdialog");
    await act(async () => concluir({ id: "n" }));
    await waitFor(() => expect(contato().value).toBe("Bruno"));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    salvar();
    await waitFor(() => expect(updateOrder).toHaveBeenCalled());
    expect(updateOrder.mock.calls[0]).toMatchObject(["b", { clientName: "Bruno" }]);
  });
});
