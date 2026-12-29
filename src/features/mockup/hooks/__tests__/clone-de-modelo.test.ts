import { describe, expect, it } from "vitest";

import { isDraftTemplate } from "../use-mockup-drafts";

/**
 * "Clonar template" copiava o `editorState` inteiro, e o selo de modelo mora
 * dentro dele (`editor_state.meta.isTemplate`). A cópia nascia template e a
 * biblioteca juntava duplicatas em Rascunhos.
 */
function estadoDaCopia(
  editorState: Record<string, unknown> | null,
  isTemplate: boolean | undefined,
): Record<string, unknown> | null {
  return isTemplate !== undefined
    ? {
        ...(editorState ?? {}),
        meta: {
          ...((editorState?.meta as Record<string, unknown> | undefined) ?? {}),
          isTemplate,
        },
      }
    : (editorState ?? null);
}

describe("clonar modelo", () => {
  const originalDoModelo = {
    canvas: { width: 100 },
    meta: { isTemplate: true, nome: "Cartaz" },
  };

  it("sem o sinalizador explicito a copia nasce template (o defeito)", () => {
    expect(isDraftTemplate(estadoDaCopia(originalDoModelo, undefined))).toBe(true);
  });

  it("com isTemplate: false a copia entra em Rascunhos como rascunho comum", () => {
    expect(isDraftTemplate(estadoDaCopia(originalDoModelo, false))).toBe(false);
  });

  it("o resto do modelo continua na copia", () => {
    const copia = estadoDaCopia(originalDoModelo, false) ?? {};
    expect(copia.canvas).toEqual({ width: 100 });
    expect((copia.meta as Record<string, unknown>).nome).toBe("Cartaz");
  });
});
