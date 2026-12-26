import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  NOME_DO_LOCK,
  conferir,
  hashDaPasta,
  hashDoArquivo,
  listarArquivos,
} from "./check-promo-tarefas.mjs";

let tmp;

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "promo-tarefas-"));
});

afterEach(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

/** Cria a copia vendor com um arquivo e o lock correspondente. */
function vendor(conteudo = "export const a = 1;\n") {
  const destino = "supabase/functions/_shared/promo-tarefas";
  fs.mkdirSync(path.join(tmp, destino), { recursive: true });
  const arquivo = path.join(tmp, destino, "api.ts");
  fs.writeFileSync(arquivo, conteudo);
  const lock = {
    versao: "0.22.0",
    pastas: {
      "edge/_shared/promo-tarefas": {
        destino,
        arquivos: { "api.ts": hashDoArquivo(arquivo) },
        hash: hashDaPasta(path.join(tmp, destino)).hash,
      },
    },
  };
  fs.writeFileSync(path.join(tmp, NOME_DO_LOCK), JSON.stringify(lock));
  return { destino, arquivo, lock };
}

describe("check-promo-tarefas", () => {
  it("copia intacta nao gera problema", () => {
    vendor();
    expect(conferir(tmp)).toEqual([]);
  });

  it("arquivo editado a mao e detectado", () => {
    const { arquivo } = vendor();
    fs.writeFileSync(arquivo, "export const a = 2; // alterado\n");
    const problemas = conferir(tmp);
    expect(problemas.join(" ")).toMatch(/api\.ts/);
  });

  it("arquivo extra no destino e detectado", () => {
    const { destino } = vendor();
    fs.writeFileSync(path.join(tmp, destino, "extra.ts"), "export const b = 1;\n");
    expect(conferir(tmp).length).toBeGreaterThan(0);
  });

  it("arquivo apagado do destino e detectado", () => {
    const { arquivo } = vendor();
    fs.rmSync(arquivo);
    expect(conferir(tmp).length).toBeGreaterThan(0);
  });

  it("CRLF do Windows nao conta como edicao (normalizacao proposital)", () => {
    const a = path.join(tmp, "a.ts");
    const b = path.join(tmp, "b.ts");
    fs.writeFileSync(a, "linha1\nlinha2\n");
    fs.writeFileSync(b, "linha1\r\nlinha2\r\n");
    expect(hashDoArquivo(a)).toBe(hashDoArquivo(b));
  });

  it("hashDaPasta muda quando o conteudo muda", () => {
    const dir = path.join(tmp, "dir");
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, "x.ts"), "1");
    const antes = hashDaPasta(dir).hash;
    fs.writeFileSync(path.join(dir, "x.ts"), "2");
    expect(hashDaPasta(dir).hash).not.toBe(antes);
  });

  it("listarArquivos devolve caminhos relativos e ordenados", () => {
    const dir = path.join(tmp, "d");
    fs.mkdirSync(path.join(dir, "sub"), { recursive: true });
    fs.writeFileSync(path.join(dir, "b.ts"), "");
    fs.writeFileSync(path.join(dir, "a.ts"), "");
    fs.writeFileSync(path.join(dir, "sub", "c.ts"), "");
    const lista = listarArquivos(dir);
    expect(lista).toContain("a.ts");
    expect(lista).toContain(path.join("sub", "c.ts"));
    expect([...lista].sort()).toEqual(lista);
  });
});
