import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Acento perdido vira `?` no meio da palavra ("cart?o", "tra?o"). Isso ja
 * chegou a tela do cliente e e sempre acidente de codificacao: o teste varre
 * `src` e falha no primeiro caso.
 */
const RAIZ = join(process.cwd(), "src");
const QUEBRADO = /\b[A-Za-zÀ-ÿ]+\?+[a-zà-ÿ]+\b/g;

/** Parametro de URL ou import do Vite que pode vir depois do `?`. */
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
  "status",
  "table",
  "token",
  "url",
]);

/** Arquivo lido em Latin-1 por engano vira "saÃda", "Ã©", "Ã§". */
const MOJIBAKE = /[\u00C2\u00C3][\u0080-\u00BF]/;

/** Unicode de substituicao: texto que chegou corrompido de outra ferramenta. */
const SUBSTITUTO = /\uFFFD/;

/** Unico `?` de regex no projeto (`jpe?g` na geracao do PDF da marca). */
const REGEX_OPCIONAL = "jpe?g";

function ehLegitimo(achado: string, linha: string): boolean {
  if (achado === REGEX_OPCIONAL) return true;
  // `?asset=1`: o `=` logo depois prova que e parametro de consulta.
  const depois = linha.slice(linha.indexOf(achado) + achado.length);
  if (depois.startsWith("=")) return true;
  const parametro = /\?([a-z]+)\b/.exec(achado)?.[1];
  return parametro !== undefined && PARAMETROS.has(parametro);
}

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) {
      return nome === "node_modules" ? [] : arquivos(caminho);
    }
    if (nome === "acentos-nao-quebrados.test.ts") return [];
    return /\.(ts|tsx|css|json)$/.test(nome) ? [caminho] : [];
  });
}

describe("acentos", () => {
  it("nenhuma palavra de src esta com acento perdido", () => {
    const quebrados: string[] = [];
    for (const caminho of arquivos(RAIZ)) {
      const linhas = readFileSync(caminho, "utf8").split("\n");
      linhas.forEach((linha, i) => {
        const onde = `${caminho.replace(process.cwd(), ".")}:${i + 1}`;
        for (const achado of linha.matchAll(QUEBRADO)) {
          if (ehLegitimo(achado[0], linha)) continue;
          quebrados.push(`${onde} ${achado[0]}`);
        }
        const mojibake = MOJIBAKE.exec(linha) ?? SUBSTITUTO.exec(linha);
        if (mojibake) quebrados.push(`${onde} ${mojibake[0]}`);
      });
    }
    expect(quebrados).toEqual([]);
  });
});
