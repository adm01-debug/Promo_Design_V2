import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// E148 — o contraste dos tokens e conferido aqui, lendo os valores do CSS.
// Trocar uma cor no index.css sem perceber que ela ficou ilegivel reprova.

type Token = { h: number; s: number; l: number };

const CSS = readFileSync(resolve(process.cwd(), "src/index.css"), "utf8");

function bloco(seletor: string): string {
  const i = CSS.indexOf(seletor);
  if (i < 0) throw new Error(`Bloco ${seletor} nao encontrado em src/index.css`);
  return CSS.slice(i, CSS.indexOf("}", i));
}

function tokens(texto: string): Map<string, Token> {
  const mapa = new Map<string, Token>();
  const re = /--([a-z0-9-]+):\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%;/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(texto)) !== null) {
    mapa.set(m[1], { h: Number(m[2]), s: Number(m[3]), l: Number(m[4]) });
  }
  return mapa;
}

const ESCURO = tokens(bloco(":root {"));

function temaClaro(): Map<string, Token> {
  const claro = new Map(ESCURO);
  for (const [k, v] of tokens(bloco(".light {"))) claro.set(k, v);
  return claro;
}

const TEMAS: Array<[string, Map<string, Token>]> = [
  ["escuro", ESCURO],
  ["claro", temaClaro()],
];

function hslParaRgb({ h, s, l }: Token): [number, number, number] {
  const sat = s / 100;
  const lum = l / 100;
  const c = (1 - Math.abs(2 * lum - 1)) * sat;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lum - c / 2;
  let rgb: [number, number, number];
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return rgb.map((v) => Math.min(255, Math.max(0, (v + m) * 255))) as [number, number, number];
}

function luminancia(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: Token, b: Token): number {
  const la = luminancia(hslParaRgb(a));
  const lb = luminancia(hslParaRgb(b));
  const [claro, escuro] = la > lb ? [la, lb] : [lb, la];
  return (claro + 0.05) / (escuro + 0.05);
}

// Superpor a cor sobre o fundo, como o CSS faz com /0.15.
function sobre(fundo: Token, cor: Token, opacidade: number): Token {
  const a = hslParaRgb(fundo);
  const b = hslParaRgb(cor);
  const rgb = a.map((v, i) => v * (1 - opacidade) + b[i] * opacidade) as [number, number, number];
  return rgbParaHsl(rgb);
}

function rgbParaHsl([r, g, b]: [number, number, number]): Token {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: s * 100, l: l * 100 };
}

const FUNDOS = ["background", "card", "popover", "surface-1", "surface-2", "surface-3", "muted"];
const TEXTOS = [
  "foreground",
  "muted-foreground",
  "primary-text",
  "secondary-text",
  "accent-text",
  "destructive-text",
  "success-text",
  "warning-text",
  "info-text",
];
const PREENCHIMENTOS = [
  "primary",
  "secondary",
  "accent",
  "destructive",
  "success",
  "warning",
  "info",
];
const STATUS = [
  "status-aberta",
  "status-aprovada",
  "status-producao",
  "status-pronta",
  "status-entregue",
  "status-concluida",
  "status-cancelada",
];

function pegar(mapa: Map<string, Token>, tema: string, nome: string): Token {
  const t = mapa.get(nome);
  if (!t) throw new Error(`Token --${nome} nao existe no tema ${tema}`);
  return t;
}

describe("contraste dos tokens", () => {
  it("todos os tokens do padrao existem nos dois temas", () => {
    for (const [tema, mapa] of TEMAS) {
      for (const nome of [...TEXTOS, ...FUNDOS, ...PREENCHIMENTOS, ...STATUS, "input", "ring"]) {
        expect(mapa.get(nome), `--${nome} no tema ${tema}`).toBeDefined();
      }
      for (const nome of PREENCHIMENTOS) {
        expect(
          mapa.get(`${nome}-foreground`),
          `--${nome}-foreground no tema ${tema}`,
        ).toBeDefined();
      }
    }
  });

  describe.each(TEMAS)("tema %s", (tema, mapa) => {
    it.each(TEXTOS.flatMap((texto) => FUNDOS.map((fundo) => [texto, fundo] as const)))(
      "texto %s sobre %s >= 4,5:1",
      (texto, fundo) => {
        const razao = contraste(pegar(mapa, tema, texto), pegar(mapa, tema, fundo));
        expect(
          razao,
          `${texto} sobre ${fundo} no tema ${tema}: ${razao.toFixed(2)}:1`,
        ).toBeGreaterThanOrEqual(4.5);
      },
    );

    it.each(PREENCHIMENTOS.map((nome) => [nome] as const))("texto do botao %s >= 4,5:1", (nome) => {
      const razao = contraste(pegar(mapa, tema, `${nome}-foreground`), pegar(mapa, tema, nome));
      expect(
        razao,
        `${nome}-foreground sobre ${nome} no tema ${tema}: ${razao.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(4.5);
    });

    it.each(["input", "ring"].flatMap((c) => ["background", "card"].map((f) => [c, f] as const)))(
      "controle %s sobre %s >= 3:1",
      (controle, fundo) => {
        const razao = contraste(pegar(mapa, tema, controle), pegar(mapa, tema, fundo));
        expect(
          razao,
          `${controle} sobre ${fundo} no tema ${tema}: ${razao.toFixed(2)}:1`,
        ).toBeGreaterThanOrEqual(3);
      },
    );

    it.each(
      STATUS.flatMap((s) =>
        FUNDOS.filter((f) => f === "background" || f === "card").map((f) => [s, f] as const),
      ),
    )("situacao %s sobre %s >= 4,5:1", (nome, fundo) => {
      const fundoTingido = sobre(pegar(mapa, tema, fundo), pegar(mapa, tema, nome), 0.15);
      const razao = contraste(pegar(mapa, tema, nome), fundoTingido);
      expect(
        razao,
        `${nome} sobre ${fundo} no tema ${tema}: ${razao.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(4.5);
    });
  });
});
