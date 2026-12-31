import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Acento perdido vira `?` no meio da palavra ("cart?o", "tra?o"). Isso ja
 * chegou a tela do cliente e e sempre acidente de codificacao: o teste varre
 * `src` e falha no primeiro caso.
 */
const RAIZ = join(process.cwd(), "src");
const QUEBRADO = /\b[A-Za-zÀ-ÿ]{2,}\?[a-zà-ÿ]{1,}\b/g;
/**
 * `?` legitimo so em tres casos: import `?raw`/`?url`, `?` opcional de regex
 * (`jpe?g`) e consulta de URL cujo parametro esta nesta lista. O resto e
 * acento perdido — `cart?o` nao casa com nenhuma dessas formas.
 */
const PARAMETROS = new Set([
  "asset",
  "audit",
  "convite",
  "draft",
  "edit",
  "id",
  "json",
  "order",
  "q",
  "raw",
  "redirect",
  "signed",
  "status",
  "table",
  "token",
  "url",
]);

function ehLegitimo(achado: string): boolean {
  // `jpe?g`, `colou?r`: `?` opcional de regex — uma letra de cada lado.
  if (/[a-z]\?[a-z]\b$/i.test(achado)) return true;
  // `signed?a`, `preview?asset`: o `?` so faz parte de parametro conhecido.
  const parametro = /\?([a-z]+)\b/.exec(achado)?.[1];
  return parametro !== undefined && PARAMETROS.has(parametro);
}

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) {
      return nome === "__tests__" || nome === "node_modules" ? [] : arquivos(caminho);
    }
    return /\.(ts|tsx|css|json)$/.test(nome) ? [caminho] : [];
  });
}

describe("acentos", () => {
  it("nenhuma palavra de src esta com acento perdido", () => {
    const quebrados: string[] = [];
    for (const caminho of arquivos(RAIZ)) {
      const linhas = readFileSync(caminho, "utf8").split("\n");
      linhas.forEach((linha, i) => {
        for (const achado of linha.matchAll(QUEBRADO)) {
          if (ehLegitimo(achado[0])) continue;
          quebrados.push(`${caminho.replace(process.cwd(), ".")}:${i + 1} ${achado[0]}`);
        }
      });
    }
    expect(quebrados).toEqual([]);
  });
});
