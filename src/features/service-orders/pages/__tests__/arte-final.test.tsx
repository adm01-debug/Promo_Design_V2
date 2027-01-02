import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import ServiceOrder from "../ServiceOrder";

/** E343: o arquivo final (PDF/AI/CDR) precisa ficar na O.S., nao so o nome dele. */

const ordem = {
  id: "a",
  osNumber: "OS-a",
  date: "2026-12-31",
  clientName: "Ana",
  productName: "Caneca",
  technique: "Laser",
  quantity: "10",
  artFileDataUrl: "",
  status: "aberta",
};
const updateOrder = vi.fn(async (_id: string, _patch: Record<string, unknown>) => {});

vi.mock("@/features/service-orders", async () => ({
  useServiceOrders: () => ({
    getOrder: () => ordem,
    addOrder: vi.fn(),
    updateOrder,
    updateStatus: vi.fn(),
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  SectionTitle: () => null,
  ArtUploadField: ({ onUpload }: { onUpload: (f: File) => void }) => (
    <button onClick={() => onUpload(new File(["x"], "logo.pdf", { type: "application/pdf" }))}>
      anexarPdf
    </button>
  ),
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
  useFileUpload: () => ({ uploadFile: vi.fn(async () => "u1/art-files/logo.pdf") }),
  artStoragePathFromValue: (v: string) => v || null,
  resolveArtSignedUrl: async () => "https://storage.example/logo.pdf?token=t",
  isInlineArt: () => false,
}));

describe("arquivo final da O.S.", () => {
  it("grava o caminho do PDF enviado, nao so o nome", async () => {
    render(
      <MemoryRouter initialEntries={["/mockup/service-order?edit=a"]}>
        <ServiceOrder />
      </MemoryRouter>,
    );
    // Envio e assinatura da URL sao assincronos: deixa assentar antes de salvar.
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "anexarPdf" }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "salvarTopo" }));
    });

    expect(updateOrder).toHaveBeenCalled();
    expect(updateOrder.mock.calls[0][1]).toMatchObject({
      artFile: "logo.pdf",
      artFileDataUrl: "u1/art-files/logo.pdf",
    });
  });
});
