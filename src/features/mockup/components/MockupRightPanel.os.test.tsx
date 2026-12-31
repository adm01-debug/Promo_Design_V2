import { describe, it, expect, vi, beforeAll } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Ordem de Servico so pode nascer com o mockup: o botao do painel deixa de
// montar a URL do produto e passa a chamar o handler que leva a imagem gerada.
vi.mock("@/hooks/use-registrar-saida", () => ({
  useRegistrarSaida: () => vi.fn().mockResolvedValue(true),
}));
vi.mock("@/hooks/use-organization", () => ({
  useOrganizations: () => ({ currentOrgId: "org-1", can: () => true }),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "user-1", email: "t@t.com" }, session: null, loading: false }),
}));
vi.mock("../hooks/use-products", () => ({
  useProductImages: () => ({ data: [] }),
}));

import MockupRightPanel from "./MockupRightPanel";

const navigate = vi.fn();
vi.mock("react-router-dom", async (importOriginal) => {
  const real = await importOriginal<typeof import("react-router-dom")>();
  return { ...real, useNavigate: () => navigate };
});

beforeAll(() => {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

function props(overrides: Record<string, unknown> = {}) {
  return {
    selectedProduct: {
      id: "p1",
      name: "Caneca",
      sku: "SKU-1",
      engraving_type: "Laser",
      materials: ["Ceramica"],
      colors: ["Branco"],
    },
    selectedProductImage: "/p.png",
    selectedArea: {
      id: "a1",
      location_name: "Frente",
      max_width: 10,
      max_height: 8,
      shape: "retangular",
    },
    colorVariants: [],
    selectedVariant: null,
    setSelectedVariant: vi.fn(),
    logoFile: null,
    logoPreview: null,
    logoColors: [],
    showLogo: true,
    setShowLogo: vi.fn(),
    clearLogo: vi.fn(),
    fileInputRef: { current: null },
    handleLogoUpload: vi.fn(),
    isRemovingBg: false,
    handleRemoveBg: vi.fn(),
    isSuggestingPlacement: false,
    handleSuggestPlacement: vi.fn(),
    aiReasoning: null,
    suggestedPlacement: null,
    applySuggestedPlacement: vi.fn(),
    cancelAIRequest: vi.fn(),
    blendMode: "normal",
    setBlendMode: vi.fn(),
    logoOpacity: 100,
    setLogoOpacity: vi.fn(),
    shadowEnabled: false,
    setShadowEnabled: vi.fn(),
    shadowIntensity: 40,
    setShadowIntensity: vi.fn(),
    autoFitLogo: vi.fn(),
    surfaceType: "flat",
    setSurfaceType: vi.fn(),
    isWarping: false,
    warpedLogoUrl: null,
    placement: { x: 10, y: 10, scale: 0.6, rotation: 0, flipH: false, flipV: false },
    setPlacement: vi.fn(),
    exportFormat: "png",
    setExportFormat: vi.fn(),
    handleExportPdf: vi.fn(),
    handleExportPng: vi.fn(),
    handleOpenServiceOrder: vi.fn(),
    isExporting: false,
    ...overrides,
  };
}

describe("MockupRightPanel — Gerar Ordem de Servico", () => {
  it("chama o handler da tela em vez de navegar com a url do produto", () => {
    const handleOpenServiceOrder = vi.fn();
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MockupRightPanel {...(props({ handleOpenServiceOrder }) as never)} />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Gerar Ordem de Servi/i }));

    expect(handleOpenServiceOrder).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  });
});