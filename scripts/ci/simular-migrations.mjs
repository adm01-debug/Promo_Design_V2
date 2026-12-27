#!/usr/bin/env node
/**
 * Aplica TODAS as migrations, em ordem, num Postgres vazio.
 *
 * O check estatico (scripts/check-migrations.mjs) so olha carimbo, ledger e
 * hash. Este roda o SQL de verdade: e o unico jeito de pegar migration que
 * depende de objeto criado por outra, `CREATE INDEX CONCURRENTLY` dentro de
 * transacao, `ALTER FUNCTION` de assinatura inexistente ou DDL que o Postgres
 * recusa. O "Supabase Preview" nativo nunca executou neste projeto, entao sem
 * este gate um banco novo nao subiria.
 *
 * Uso:
 *   node scripts/ci/simular-migrations.mjs --container <nome>
 *   PGURL=postgres://... node scripts/ci/simular-migrations.mjs
 *
 * --container usa `docker exec -i <nome> psql ...`; PGURL usa o psql local.
 * O banco alvo precisa ja ter scripts/ci/supabase-stub.sql aplicado.
 */
import { readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const DIR = join(raiz, "supabase", "migrations");

const args = process.argv.slice(2);
const getArg = (nome) => {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
};
const container = getArg("--container");
const pgurl = process.env.PGURL;
const banco = getArg("--db") ?? "migval";
const usuario = getArg("--user") ?? "supabase_admin";

if (!container && !pgurl) {
  console.error("Informe --container <nome> ou a variavel PGURL.");
  process.exit(2);
}

// psql recebe o arquivo pelo stdin: sem copia para o container e sem
// interpolar caminho em shell.
function psql(sql, { transacao }) {
  const parametros = ["-v", "ON_ERROR_STOP=1", "-q", "-c", "SET statement_timeout=0"];
  if (transacao) parametros.push("-1");
  parametros.push("-f", "-");

  if (container) {
    return spawnSync(
      "docker",
      [
        "exec",
        "-i",
        container,
        "psql",
        "-U",
        usuario,
        "-d",
        banco,
        "-h",
        "/var/run/postgresql",
        ...parametros,
      ],
      { input: sql, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
  }

  return spawnSync("psql", [pgurl, ...parametros], {
    input: sql,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
}

const stub = readFileSync(join(raiz, "scripts", "ci", "supabase-stub.sql"), "utf8");
const stubR = psql(stub, { transacao: false });
if (stubR.status !== 0) {
  console.error("Falha ao aplicar o stub da plataforma:\n" + (stubR.stderr || stubR.stdout));
  process.exit(1);
}

const arquivos = readdirSync(DIR)
  .filter((f) => f.endsWith(".sql"))
  .sort();
let ok = 0;
const falhas = [];

for (const arquivo of arquivos) {
  const sql = readFileSync(join(DIR, arquivo));
  // CONCURRENTLY nao roda dentro de bloco de transacao: so esses arquivos
  // sao aplicados sem -1 (mesma regra do `supabase db push`).
  const transacao = !/CONCURRENTLY/i.test(sql.toString("utf8"));
  const r = psql(sql, { transacao });
  if (r.status === 0) {
    ok += 1;
    continue;
  }
  const linhas = (r.stderr || r.stdout || "")
    .split("\n")
    .filter((l) => l.trim() && !l.includes("NOTICE"));
  falhas.push({ arquivo, detalhe: linhas.slice(-3).join("\n    ") });
}

console.log(`Migrations aplicadas: ${ok}/${arquivos.length}`);
if (falhas.length) {
  console.error(`\n${falhas.length} migration(s) NAO aplicam em banco vazio:\n`);
  for (const f of falhas) {
    console.error(`  ${f.arquivo}\n    ${f.detalhe}\n`);
  }
  process.exit(1);
}
console.log("Banco novo sobe do zero com todas as migrations ✓");
