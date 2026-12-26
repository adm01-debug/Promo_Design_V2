import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const SCRIPT = path.resolve(__dirname, "scan-orfaos.mjs");
const RAIZ = path.resolve(__dirname, "..");

let tmp;

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "scan-orfaos-"));
});

afterEach(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

/**
 * Monta um projeto minimo. O script resolve a raiz a partir da propria
 * localizacao, entao ele e copiado para dentro de `tmp/scripts/`.
 */
function projeto(arquivos) {
  fs.mkdirSync(path.join(tmp, "scripts"), { recursive: true });
  fs.copyFileSync(SCRIPT, path.join(tmp, "scripts", "scan-orfaos.mjs"));
  for (const [nome, corpo] of Object.entries(arquivos)) {
    const destino = path.join(tmp, nome);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, corpo);
  }
}

function rodar(args) {
  try {
    const saida = execFileSync(
      process.execPath,
      [path.join(tmp, "scripts", "scan-orfaos.mjs"), ...args],
      {
        cwd: tmp,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    return { codigo: 0, saida };
  } catch (erro) {
    return { codigo: erro.status, saida: `${erro.stdout ?? ""}${erro.stderr ?? ""}` };
  }
}

const APP_SADIO = {
  "src/main.tsx": 'import App from "./App";\nconsole.log(App);\n',
  "src/App.tsx": "export default function App() {\n  return null;\n}\n",
};

describe("scan-orfaos", () => {
  it("arranjo sem orfao passa no gate", () => {
    projeto(APP_SADIO);
    const r = rodar(["--gate"]);
    expect(r.codigo).toBe(0);
  });

  it("arquivo novo que ninguem importa reprova o gate", () => {
    projeto({
      ...APP_SADIO,
      "src/solto.ts": "export const solto = 1;\n",
    });
    const r = rodar(["--gate"]);
    expect(r.codigo).toBe(1);
    expect(r.saida).toMatch(/solto\.ts/);
  });

  it("o gate real do repositorio passa (separador normalizado)", () => {
    const saida = execFileSync(process.execPath, [SCRIPT, "--gate"], {
      cwd: RAIZ,
      encoding: "utf8",
    });
    expect(saida).toMatch(/Gate de orfaos: ok/);
  });
});
