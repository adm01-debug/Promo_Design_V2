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

function ehLegitimo(achado: string, linha: string): boolean {
  // Consulta de URL (`?asset=1`, `?status=aberta`): o `=` fecha o parametro.
  const depois = linha.slice(linha.indexOf(achado) + achado.length);
  if (depois.startsWith("=")) return true;
  // `?asset`, `?draft`, `?raw`: o que segue o `?` e parametro de URL ou de
  // import do Vite.
  const parametro = /\?([a-z]+)\b/.exec(achado)?.[1];
  if (parametro !== undefined && PARAMETROS.has(parametro)) return true;
  // `jpe?g`: `?` opcional de regex entre duas consoantes, nunca entre duas
  // vogais (ai nao ha acento a perder, e sim letra faltando).
  return /[bcdfghjklmnpqrstvwxyz]\?[aeiou][bcdfghjklmnpqrstvwxyz]\b/i.test(achado);
}

/**
 * Acento perdido: o `?` ocupa o lugar de uma vogal acentuada, entao a palavra
 * resultante nao fecha em consoante depois do `?` sem vogal por perto.
 */
const PERDEU_ACENTO = /[a-z]\?[a-z]*(?:[aeiou]|[a-z]\?\b)/i;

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
          if (ehLegitimo(achado[0], linha)) continue;
          quebrados.push(`${caminho.replace(process.cwd(), ".")}:${i + 1} ${achado[0]}`);
        }
      });
    }
    expect(quebrados).toEqual([]);
  });
});
