import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * Guarda contra rota orfã: toda rota registrada em `App.tsx` precisa de pelo
 * menos um ponto de entrada na UI (item de menu, `<Link to>` ou `navigate(...)`).
 *
 * O caso que originou este teste: `/dam/preview` ficou registrada em
 * `src/App.tsx` sem nenhum link ou item de menu apontando para ela — a tela
 * existia e era inalcançável pela interface.
 */

const ROOT = path.resolve(__dirname, "../../..");
const APP = path.join(ROOT, "src/App.tsx");

/** Rotas que, por desenho, não têm entrada na UI autenticada. */
const SEM_ENTRADA_POR_DESENHO = new Set([
  "*", // fallback NotFound
  "/auth", // destino do ProtectedRoute
  "/reset-password", // chegada por e-mail do Supabase
  "/mockup/approve/:token", // link externo por token
  "/brand/public/:token", // link externo por token
]);

function listarArquivosFonte(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__") continue;
      listarArquivosFonte(p, acc);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.(test|spec)\.tsx?$/.test(entry.name)) {
      acc.push(p);
    }
  }
  return acc;
}

/** Rotas registradas em App.tsx, menos as que são só alias de redirecionamento. */
function rotasRegistradas(appSource: string): string[] {
  const rotas: string[] = [];
  const re = /<Route\b([\s\S]*?)(?:\/>|>)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(appSource))) {
    const bloco = m[1];
    const rota = /path="([^"]+)"/.exec(bloco)?.[1];
    if (!rota) continue;
    // alias de redirecionamento: <Route path="/x" element={<Navigate to="/y" />} />
    if (/<Navigate\b/.test(bloco)) continue;
    rotas.push(rota);
  }
  return [...new Set(rotas)];
}

describe("rotas registradas têm ponto de entrada na UI", () => {
  const appSource = fs.readFileSync(APP, "utf8");
  const rotas = rotasRegistradas(appSource);
  const fontes = listarArquivosFonte(path.join(ROOT, "src")).filter((f) => f !== APP);
  // `navigate(..., { replace: true })` é a própria tela reescrevendo a URL dela
  // (restauração de sessão, sincronismo de filtros). Isso não é entrada: quem já
  // está na rota não precisa de link para chegar nela.
  const AUTO_NAVEGACAO = /navigate\((?:[^;]*?)\{\s*replace:\s*true\s*\}\s*\)/g;
  const corpo = fontes
    .map((f) => fs.readFileSync(f, "utf8").replace(AUTO_NAVEGACAO, ""))
    .join("\n");

  it("extrai as rotas de App.tsx", () => {
    expect(rotas.length).toBeGreaterThan(30);
    expect(rotas).toContain("/dam/preview");
  });

  it.each(rotas.filter((r) => !SEM_ENTRADA_POR_DESENHO.has(r)))(
    "rota %s é alcançável por menu, Link ou navigate",
    (rota) => {
      // Rotas com parâmetro são montadas por template string; compara-se o prefixo.
      const alvo = rota.includes(":") ? rota.slice(0, rota.indexOf(":")) : rota;
      expect(corpo.includes(`"${alvo}`) || corpo.includes(`\`${alvo}`)).toBe(true);
    },
  );
});
