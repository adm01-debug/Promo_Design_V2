import { describe, it, expect } from "vitest";
import {
  formatDateBr,
  formatDateTimeBr,
  formatNumberBr,
  formatBytes,
  maskPhone,
} from "@/lib/format";

describe("formatDateBr", () => {
  it("converte ISO para dd/mm/aaaa", () => {
    expect(formatDateBr("2026-12-29")).toBe("29/12/2026");
  });

  it("nao desloca o dia quando a data e meia-noite UTC", () => {
    expect(formatDateBr("2026-12-29T00:00:00Z")).toBe("29/12/2026");
    expect(formatDateBr("2026-01-01T00:00:00.000Z")).toBe("01/01/2026");
  });

  it("devolve travessao para vazio e o valor cru quando nao e data", () => {
    expect(formatDateBr(null)).toBe("—");
    expect(formatDateBr("")).toBe("—");
    expect(formatDateBr("a combinar")).toBe("a combinar");
  });
});

describe("formatDateTimeBr", () => {
  it("formata no fuso de Brasilia", () => {
    expect(formatDateTimeBr("2026-12-29T15:30:00Z")).toBe("29/12/2026 12:30");
  });
});

describe("formatNumberBr", () => {
  it("usa ponto de milhar", () => {
    expect(formatNumberBr(3000)).toBe("3.000");
    expect(formatNumberBr(1500000)).toBe("1.500.000");
  });

  it("respeita as casas pedidas", () => {
    expect(formatNumberBr(1.5, 1)).toBe("1,5");
  });

  it("devolve travessao para valor invalido", () => {
    expect(formatNumberBr(undefined)).toBe("—");
    expect(formatNumberBr(Number.NaN)).toBe("—");
  });
});

describe("formatBytes", () => {
  it("usa virgula decimal e unidade certa", () => {
    expect(formatBytes(1572864)).toBe("1,5 MB");
    expect(formatBytes(348160)).toBe("340 KB");
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(12 * 1024 * 1024)).toBe("12 MB");
  });

  it("devolve travessao para ausente", () => {
    expect(formatBytes(null)).toBe("—");
    expect(formatBytes(undefined)).toBe("—");
  });
});

describe("maskPhone", () => {
  it("mascara fixo de 10 digitos", () => {
    expect(maskPhone("1134567890")).toBe("(11) 3456-7890");
  });

  it("mascara celular de 11 digitos", () => {
    expect(maskPhone("11987654321")).toBe("(11) 98765-4321");
  });

  it("preserva DDI e ramal sem destruir o valor", () => {
    expect(maskPhone("+5511987654321")).toBe("+5511987654321");
    expect(maskPhone("1134567890123")).toBe("1134567890123");
  });
});
