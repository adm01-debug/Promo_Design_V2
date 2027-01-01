import { describe, expect, it, vi, beforeEach, beforeAll } from "vitest";
import { render, screen, fireEvent, act, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { toast } from "sonner";

// O Radix mede os itens com ReactDOM.flushSync ao abrir; dentro de um act() ele renderiza nanossegundos.
vi.mock("react-dom", async (importOriginal) => {
  const real = await importOriginal<typeof import("react-dom")>();
  return { ...real, flushSync: (fn: unknown) => (fn as () => void)() };
});

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), message: vi.fn(), info: vi.fn() },
}));

import ServiceOrder from "../ServiceOrder";
import type { OsStatus } from "@/features/service-orders";

/**
 * E058/D12=A: trocar a situacao dentro da OS grava na hora, com aviso; se o banco
 * recusa, o seletor volta para a situacao antiga. Cancelar pede confirmacao.
 */

const base = {
  osNumber: "OS-1",
  date: "2026-12-31",
  clientName: "Ana",
  productName: "Caneca",
  technique: "Laser",
  quantity: "10",
  artFileDataUrl: "",
};
const ordens: Record<string, typeof base & { id: string; status: OsStatus }> = {
  a: { ...base, id: "a", status: "aberta" },
};

const updateOrder = vi.fn(async () => {});
const updateStatus = vi.fn(async () => {});
const addOrder = vi.fn(async () => ({ id: "n" }));

vi.mock("@/features/service-orders", async () => {
  const real = await vi.importActual<typeof import("@/features/service-orders")>(
    "@/features/service-orders",
  );
  return {
    ...real,
    useServiceOrders: () => ({
      getOrder: (id: string) => ordens[id],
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
  };
});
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

const abrir = () =>
  render(
    <MemoryRouter initialEntries={["/mockup/service-order?edit=a"]}>
      <ServiceOrder />
    </MemoryRouter>,
  );

/** Abre o menu suspenso como num clique de mouse de verdade (Radix le o tipo do ponteiro). */
const abrirSeletor = (el: HTMLElement) => {
  fireEvent(el, pointer("pointerdown"));
  if (el.getAttribute("aria-expanded") !== "true") fireEvent.keyDown(el, { key: "Enter" });
};

/** O ambiente de teste troca acentos por "?", por isso acha o seletor pelo inicio do rotulo. */
const acharSeletor = () =>
  (screen.getAllByRole("combobox") as Array<HTMLElement & { textContent: string }>).find(
    (el) =>
      (el.textContent ?? "").trim().startsWith("Situa") ||
      (el.getAttribute("aria-label") ?? "").length > 0 ||
      (el.id !== "" &&
        (document.querySelector(`label[for="${el.id}"]`)?.textContent ?? "").includes("Situa")),
  );

const listaAberta = () => document.querySelector<HTMLElement>('[role="listbox"]')!;

// O Radix le `event.pointerType`; o jsdom nao define PointerEvent, entao o wrapper o cria para nos.
const pointer = (type: string) => {
  const Ctor =
    (window as unknown as { PointerEvent?: typeof MouseEvent }).PointerEvent ?? MouseEvent;
  const ev = new Ctor(type, { bubbles: true, cancelable: true });
  Object.defineProperty(ev, "pointerType", { value: "mouse" });
  return ev;
};

/** Abre o seletor de situacao e devolve as opcoes oferecidas. */
const opcoes = async () => {
  abrirSeletor(acharSeletor()!);
  return Array.from(listaAberta().querySelectorAll<HTMLElement>('[role="option"]')).map((o) =>
    (o.textContent ?? "").trim(),
  );
};

const escolher = async (rotulo: string) => {
  const combo = acharSeletor()!;
  abrirSeletor(combo);
  const lista = listaAberta();
  const opcao = Array.from(lista.querySelectorAll<HTMLElement>('[role="option"]')).find(
    (o) => (o.textContent ?? "").trim() === rotulo,
  )!;
  // Teclado: foca a opcao, como as setas fazem, e confirma com Enter (como num usuario real).
  // Teclado: foca a opcao, como as setas fazem, e confirma com Enter (como num usuario real).
  // Dentro de um act(assincrono) o React drena a fila ate zerar; o fechamento do Radix agenda um
  // setImmediate que nunca esvazia sozinho e cada caso gastava ~20s. Com act sincrono + espera da lista
  // sumir, os updates do fechamento ainda sao processados dentro do mesmo turno.
  act(() => {
    opcao.focus();
    fireEvent.keyDown(opcao, { key: "Enter" });
  });
  await vi.waitFor(() => {
    expect(document.querySelector("[role=listbox]")).toBeNull();
  });
};

const seletor = () => acharSeletor()!;

describe("trocar a situacao dentro da OS", () => {
  beforeAll(() => {
    // O Radix rola a opcao ativa para a vista e usa captura de ponteiro; o jsdom nao tem isso.
    Element.prototype.scrollIntoView = Element.prototype.scrollIntoView ?? (() => {});
    Element.prototype.hasPointerCapture = Element.prototype.hasPointerCapture ?? (() => false);
    Element.prototype.releasePointerCapture = Element.prototype.releasePointerCapture ?? (() => {});
  });

  beforeEach(() => {
    // Radix deixa um <script> de foco no corpo do documento, que impede a limpeza automatica.
    document.querySelectorAll("script").forEach((el) => el.remove());
    document.body.style.pointerEvents = "";
    cleanup();
    updateStatus.mockClear();
    updateStatus.mockResolvedValue(undefined);
    updateOrder.mockClear();
  });

  it("escolher Aprovada grava na hora, sem clicar em Salvar (FE-03)", async () => {
    abrir();
    await escolher("Aprovada");
    expect(updateStatus).toHaveBeenCalledWith("a", "aprovada");
    expect(updateOrder).not.toHaveBeenCalled();
  });

  it("quando o banco recusa, avisa e o seletor volta para a situacao anterior", async () => {
    updateStatus.mockRejectedValueOnce(new Error("Nao e possivel mudar de Aberta para Aprovada."));
    abrir();
    await escolher("Aprovada");
    expect(toast.error).toHaveBeenCalled();
    expect(seletor().textContent).toContain("Aberta");
    expect(seletor().textContent).not.toContain("Aprovada");
  });

  it("escolher Cancelada abre a confirmacao com o numero da OS e so grava ao confirmar", async () => {
    abrir();
    await escolher("Cancelada");
    const janela = document.querySelector<HTMLElement>('[role="alertdialog"]')!;
    expect(janela).toBeTruthy();
    expect(janela.textContent).toContain("OS-1");
    expect(updateStatus).not.toHaveBeenCalled();
    const confirmar = Array.from(janela.querySelectorAll<HTMLButtonElement>("button")).find(
      (b) => (b.textContent ?? "").trim() === "Cancelar OS",
    )!;
    expect(confirmar).toBeTruthy();
    await act(async () => {
      fireEvent.click(confirmar);
    });
    expect(updateStatus).toHaveBeenCalledWith("a", "cancelada");
  });

  it("trocar a situacao nao mexe no texto digitado e ele segue como nao salvo", async () => {
    abrir();
    const contato = screen.getByRole("textbox", { name: /Nome do contato/ }) as HTMLInputElement;
    fireEvent.change(contato, { target: { value: "Ana Maria" } });
    await escolher("Aprovada");
    expect(updateStatus).toHaveBeenCalledWith("a", "aprovada");
    expect(contato.value).toBe("Ana Maria");
    await act(async () => {
      // Ha dois botoes Salvar (barra de cima e rodape); qualquer um dispara o mesmo envio.
      fireEvent.click(screen.getAllByRole("button", { name: "Salvar" })[0]);
    });
    expect(updateOrder).toHaveBeenCalledTimes(1);
    const [alvo, dados] = updateOrder.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(alvo).toBe("a");
    expect(dados).toMatchObject({ clientName: "Ana Maria" });
    expect(dados).not.toHaveProperty("status");
  });

  it("so oferece os proximos passos validos: aberta pede Aprovada ou Cancelada (FE-04)", async () => {
    abrir();
    expect(await opcoes()).toEqual(["Aberta", "Aprovada", "Cancelada"]);
  });
});
