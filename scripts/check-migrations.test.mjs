import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const SCRIPT = path.resolve(__dirname, "check-migrations.mjs");
const RAIZ = path.resolve(__dirname, "..");

let tmp;

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "check-migrations-"));
});

afterEach(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

/** Monta um projeto Supabase minimo e devolve os caminhos que o script usa. */
function cenario({ ledger, arquivos = {}, config = 'project_id = "abcdefghijklmnopqrst"\n' }) {
  const dirMig = path.join(tmp, "migrations");
  fs.mkdirSync(dirMig, { recursive: true });
  fs.writeFileSync(path.join(tmp, "config.toml"), config);
  for (const [nome, corpo] of Object.entries(arquivos)) {
    fs.writeFileSync(path.join(dirMig, nome), corpo);
  }
  const caminhoLedger = path.join(dirMig, "ledger.json");
  if (ledger !== undefined) {
    fs.writeFileSync(caminhoLedger, typeof ledger === "string" ? ledger : JSON.stringify(ledger));
  }
  return { caminhoLedger, dirMig };
}

function rodar(args) {
  try {
    const saida = execFileSync(process.execPath, [SCRIPT, ...args], {
      cwd: tmp,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { codigo: 0, saida };
  } catch (erro) {
    return { codigo: erro.status, saida: `${erro.stdout ?? ""}${erro.stderr ?? ""}` };
  }
}

// `aplicada_em: null` = migration ainda nao aplicada, entao o sha do ledger e
// ignorado e o `--registrar` pode preencher sem acusar migration_imutavel.
const LEDGER_OK = {
  confirm_project_ref: "abcdefghijklmnopqrst",
  migrations: [{ arquivo: "20260101000000_a.sql", aplicada_em: null, sha256: null }],
};

it("confere o mesmo sha em checkout COM e SEM CR (Windows x Linux/CI)", () => {
  const { caminhoLedger, dirMig } = cenario({
    ledger: { migrations: [] },
    arquivos: { "20260101000000_a.sql": "select 1 from t;\n" },
  });
  // Ledger gravado num clone Linux (LF).
  rodar(["--ledger", caminhoLedger, "--registrar"]);
  const lf = JSON.parse(fs.readFileSync(caminhoLedger, "utf8")).migrations[0];
  expect(lf.sha256).toMatch(/^[0-9a-f]{64}$/);

  // Mesmo arquivo, agora num clone Windows com core.autocrlf=true (CRLF).
  fs.writeFileSync(path.join(dirMig, "20260101000000_a.sql"), "select 1 from t;\r\n");
  const r = rodar(["--ledger", caminhoLedger]);
  expect(r.status).toBe(0);
  expect(r.stderr).not.toContain("migration_imutavel");
});

describe("check-migrations", () => {
  it("aceita o ledger real do repositorio (nenhum problema)", () => {
    const saida = execFileSync(
      process.execPath,
      [SCRIPT, "--ledger", path.join(RAIZ, "supabase/migrations/ledger.json")],
      { cwd: RAIZ, encoding: "utf8" },
    );
    expect(saida).toMatch(/nenhum problema/);
  });

  it("reprova migration no disco que nao esta no ledger", () => {
    const { caminhoLedger } = cenario({
      ledger: LEDGER_OK,
      arquivos: {
        "20260101000000_a.sql": "create table t (id int);",
        "20260201000000_nova.sql": "create table u (id int);",
      },
    });
    const r = rodar(["--ledger", caminhoLedger]);
    expect(r.codigo).toBe(1);
    expect(r.saida).toMatch(/nao registrada|fora do ledger|20260201000000_nova/);
  });

  it("reprova corpo vazio", () => {
    const { caminhoLedger } = cenario({
      ledger: LEDGER_OK,
      arquivos: { "20260101000000_a.sql": "  \n\n" },
    });
    const r = rodar(["--ledger", caminhoLedger]);
    expect(r.codigo).toBe(1);
  });

  it("reprova migration aplicada que teve o conteudo reescrito", () => {
    const { caminhoLedger } = cenario({
      ledger: {
        confirm_project_ref: "abcdefghijklmnopqrst",
        migrations: [
          {
            arquivo: "20260101000000_a.sql",
            aplicada_em: "2026-01-01T00:00:00Z",
            sha256: "deadbeef",
          },
        ],
      },
      arquivos: { "20260101000000_a.sql": "create table t (id int);" },
    });
    const r = rodar(["--ledger", caminhoLedger]);
    expect(r.codigo).toBe(1);
    expect(r.saida).toMatch(/migration_imutavel/);
  });

  it("le ledger gravado com BOM (editor do Windows)", () => {
    const { caminhoLedger } = cenario({
      ledger: `\uFEFF${JSON.stringify(LEDGER_OK)}`,
      arquivos: { "20260101000000_a.sql": "create table t (id int);" },
    });
    const r = rodar(["--ledger", caminhoLedger]);
    expect(r.saida).toMatch(/nenhum problema/);
    expect(r.codigo).toBe(0);
  });

  it("ledger ilegivel falha com mensagem propria, nao com SyntaxError", () => {
    const { caminhoLedger } = cenario({ ledger: "{ isso nao e json", arquivos: {} });
    const r = rodar(["--ledger", caminhoLedger]);
    expect(r.codigo).toBe(1);
    expect(r.saida).toMatch(/ledger_invalido/);
    expect(r.saida).not.toMatch(/SyntaxError/);
  });

  it("--registrar preserva aplicada que sumiu do disco", () => {
    const { caminhoLedger } = cenario({
      ledger: {
        confirm_project_ref: "abcdefghijklmnopqrst",
        migrations: [
          {
            arquivo: "20251201000000_sumiu.sql",
            aplicada_em: "2025-12-01T00:00:00Z",
            sha256: "abc",
          },
        ],
      },
      arquivos: { "20260101000000_a.sql": "create table t (id int);" },
    });
    rodar(["--ledger", caminhoLedger, "--registrar"]);
    const gravado = JSON.parse(fs.readFileSync(caminhoLedger, "utf8"));
    const arquivos = gravado.migrations.map((m) => m.arquivo);
    expect(arquivos).toContain("20251201000000_sumiu.sql");
    expect(arquivos).toContain("20260101000000_a.sql");
  });

  it("--registrar preenche o sha da migration nova", () => {
    const { caminhoLedger } = cenario({
      ledger: LEDGER_OK,
      arquivos: { "20260101000000_a.sql": "create table t (id int);" },
    });
    rodar(["--ledger", caminhoLedger, "--registrar"]);
    const gravado = JSON.parse(fs.readFileSync(caminhoLedger, "utf8"));
    expect(gravado.migrations[0].sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});
