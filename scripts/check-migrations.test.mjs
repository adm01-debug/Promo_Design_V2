import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

describe("checkout com CRLF (Windows) x LF (Linux/CI)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("confere o mesmo sha nos dois e o --registrar nao diverge entre eles", () => {
    const corpoLf = "select 1 from t;\n";
    const corpoCrlf = corpoLf.replace(/\n/g, "\r\n");
    const sha = (texto) => crypto.createHash("sha256").update(texto).digest("hex");

    const linux = cenario({
      ledger: { migrations: [] },
      arquivos: { "20260101000000_a.sql": corpoLf },
    });
    rodar(["--ledger", linux.caminhoLedger, "--registrar"]);
    const lf = JSON.parse(fs.readFileSync(linux.caminhoLedger, "utf8")).migrations[0];

    const windows = cenario({
      ledger: { migrations: [] },
      arquivos: { "20260101000000_a.sql": corpoCrlf },
    });
    rodar(["--ledger", windows.caminhoLedger, "--registrar"]);
    const crlf = JSON.parse(fs.readFileSync(windows.caminhoLedger, "utf8")).migrations[0];

    const normalizado = sha(corpoLf);
    expect(lf.sha256).toBe(normalizado);
    expect(crlf.sha256).toBe(normalizado);

    // O mesmo ledger tem que passar depois de um deploy (aplicada_em preenchido)
    // e num checkout com CRLF: e onde o gate de imutabilidade roda de verdade.
    const aplicado = {
      confirm_project_ref: "abcdefghijklmnopqrst",
      migrations: [
        { arquivo: "20260101000000_a.sql", aplicada_em: "2026-01-01T00:00:00Z", sha256: lf.sha256 },
      ],
    };
    const { caminhoLedger } = cenario({
      ledger: aplicado,
      arquivos: { "20260101000000_a.sql": corpoCrlf },
    });
    const r = rodar(["--ledger", caminhoLedger]);
    expect(r.codigo).toBe(0);
    expect(r.saida).not.toContain("migration_imutavel");
  });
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
