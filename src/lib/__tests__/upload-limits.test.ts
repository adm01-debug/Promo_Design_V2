import { describe, expect, it } from "vitest";
import {
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_MB,
  UPLOAD_TOO_LARGE_MESSAGE,
  exceedsUploadLimit,
} from "../upload-limits";

describe("upload-limits", () => {
  it("expõe o teto em MB e bytes de forma coerente", () => {
    expect(MAX_UPLOAD_BYTES).toBe(MAX_UPLOAD_MB * 1024 * 1024);
  });

  it("aceita arquivo exatamente no limite", () => {
    expect(exceedsUploadLimit({ size: MAX_UPLOAD_BYTES })).toBe(false);
  });

  it("recusa arquivo 1 byte acima do limite", () => {
    expect(exceedsUploadLimit({ size: MAX_UPLOAD_BYTES + 1 })).toBe(true);
  });

  it("artes acima do antigo teto de 2 MB passam a ser aceitas", () => {
    expect(exceedsUploadLimit({ size: 5 * 1024 * 1024 })).toBe(false);
  });

  it("mensagem de erro cita o limite configurado", () => {
    expect(UPLOAD_TOO_LARGE_MESSAGE).toContain(`${MAX_UPLOAD_MB}MB`);
  });
});
