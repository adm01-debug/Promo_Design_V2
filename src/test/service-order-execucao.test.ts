import { describe, expect, it } from "vitest";
import {
  EXECUCAO_LABELS,
  serviceOrderSchema,
  type ServiceOrderData,
} from "@/features/service-orders/types";
import { generateServiceOrderPdf } from "@/features/service-orders/lib/ServiceOrderPdf";

/**
 * `execucao` = onde a peca e gravada (`interna` Fast / `externa` fabricado).
 * O campo alimenta o aviso `os.closed` ao Fast e ao Supply; OS criada antes da
 * coluna nao tem valor e precisa continuar salvando (ausente = nao informado).
 */
function makeForm(overrides: Partial<ServiceOrderData> = {}): ServiceOrderData {
  return {
    osNumber: "OS-0001",
    date: "2025-01-01",
    deliveryDate: "",
    clientName: "Acme",
    clientCompany: "",
    clientPhone: "",
    clientEmail: "",
    productName: "Caneca",
    productSku: "",
    productMaterial: "",
    productColors: "",
    technique: "Laser Fiber",
    areaName: "",
    areaWidth: "",
    areaHeight: "",
    areaShape: "",
    artColors: "",
    artDpi: "300",
    artFile: "",
    artFileDataUrl: "",
    quantity: "10",
    observations: "",
    mockupImageUrl: "",
    identificacaoCaixa: "",
    materialEvento: false,
    aprovarPrimeiraPeca: false,
    qtdCompra: "",
    qtdLiberada: "",
    fazParteKit: false,
    gravacaoDetalhe: "",
    execucao: "",
    artAssetId: null,
    ...overrides,
  };
}

describe("execucao da OS", () => {
  it("aceita interna, externa e vazio (nao informado)", () => {
    for (const valor of ["interna", "externa", ""] as const) {
      expect(serviceOrderSchema.safeParse(makeForm({ execucao: valor })).success).toBe(true);
    }
  });

  it("aceita OS antiga sem o campo", () => {
    const { execucao: _omitido, ...semCampo } = makeForm();
    expect(serviceOrderSchema.safeParse(semCampo).success).toBe(true);
  });

  it("recusa valor fora do dominio", () => {
    const form = { ...makeForm(), execucao: "terceirizada" } as unknown as ServiceOrderData;
    expect(serviceOrderSchema.safeParse(form).success).toBe(false);
  });

  it("tem rotulo para cada valor do dominio", () => {
    expect(Object.keys(EXECUCAO_LABELS).sort()).toEqual(["externa", "interna"]);
  });

  it("gera o PDF com a execucao informada", () => {
    const pdf = generateServiceOrderPdf(makeForm({ execucao: "externa", artAssetId: null }));
    expect(pdf.output("arraybuffer").byteLength).toBeGreaterThan(0);
  });
});
