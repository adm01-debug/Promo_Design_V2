import { describe, it, expect } from "vitest";
import { assinaturaDoRascunho, type EstadoDoRascunho } from "../assinatura-do-rascunho";

const base: EstadoDoRascunho = {
  placements: { frente: { x: 10, y: 20, scale: 1, rotation: 0, flipH: false, flipV: false } },
  logoPreview: "data:image/png;base64,aaa",
  logoOpacity: 1,
  blendMode: "normal",
  surfaceType: "flat",
  shadowEnabled: false,
  shadowIntensity: 0.5,
  approvedViews: new Set(["frente"]),
  watermarkConfig: { enabled: false },
  selectedClientId: null,
};

describe("assinaturaDoRascunho", () => {
  it("nao muda quando o conteudo e o mesmo, mesmo com objetos novos", () => {
    const a = assinaturaDoRascunho(base);
    const b = assinaturaDoRascunho({
      ...base,
      placements: structuredClone(base.placements),
      approvedViews: new Set(["frente"]),
      watermarkConfig: { enabled: false },
    });
    expect(b).toBe(a);
  });

  it("muda quando a arte muda", () => {
    const outra = assinaturaDoRascunho({ ...base, logoPreview: "data:image/png;base64,bbb" });
    expect(outra).not.toBe(assinaturaDoRascunho(base));
  });

  it("muda quando uma peca se move", () => {
    const movida = assinaturaDoRascunho({
      ...base,
      placements: { frente: { x: 11, y: 20, scale: 1, rotation: 0, flipH: false, flipV: false } },
    });
    expect(movida).not.toBe(assinaturaDoRascunho(base));
  });

  it("a ordem das vistas aprovadas nao gera gravacao a mais", () => {
    const a = assinaturaDoRascunho({ ...base, approvedViews: ["frente", "verso"] });
    const b = assinaturaDoRascunho({ ...base, approvedViews: new Set(["verso", "frente"]) });
    const c = assinaturaDoRascunho({ ...base, approvedViews: ["verso", "frente"] });
    expect(c).toBe(b);
    expect(a).not.toBe(b);
  });
});
