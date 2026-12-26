/**
 * Varredura de codigo orfao em `src/`.
 *
 * Orfao = arquivo de `src/` que exporta algo e e inalcancavel a partir das
 * entradas reais do bundle (`src/main.tsx`) — ilhas incluidas (orfao importado
 * so por orfao) e arquivos usados so por teste.
 *
 * Resolve alias `@/`, imports relativos, `index.*` de pasta, `import()` dinamico
 * e `require()`. Re-export em barrel (`index.ts`) NAO conta como uso: a aresta
 * barrel -> arquivo so e seguida quando algum importador pede, pelo barrel, um
 * simbolo que aquele arquivo publica.
 *
 * Uso: `node scripts/scan-orfaos.mjs`
 */
import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const ROOT = path.resolve(url.fileURLToPath(new URL(".", import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const EXTS = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"];
const walk = (d, o = []) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    e.isDirectory() ? walk(p, o) : o.push(p);
  }
  return o;
};
const allFiles = walk(SRC).filter((f) => EXTS.includes(path.extname(f)));
const rel = (f) => path.relative(ROOT, f).split(path.sep).join("/");
const code = new Map(allFiles.map((f) => [f, fs.readFileSync(f, "utf8")]));

function resolve(spec, fromFile) {
  let base;
  if (spec.startsWith("@/")) base = path.join(SRC, spec.slice(2));
  else if (/^\.\.?($|[/\\])/.test(spec)) base = path.resolve(path.dirname(fromFile), spec);
  else return null;
  if (fs.existsSync(base) && fs.statSync(base).isFile()) return base;
  for (const e of EXTS) if (fs.existsSync(base + e)) return base + e;
  const noExt = base.replace(/\.(js|jsx)$/, "");
  for (const e of EXTS) if (fs.existsSync(noExt + e)) return noExt + e;
  if (fs.existsSync(base) && fs.statSync(base).isDirectory())
    for (const e of EXTS)
      if (fs.existsSync(path.join(base, "index" + e))) return path.join(base, "index" + e);
  return null;
}

// parse an import/export statement list: returns {spec, names:[] | '*' , isReExport}
function parseModuleRefs(src) {
  const refs = [];
  const re = /(?:^|[\s;})])(import|export)\s+([\s\S]*?)\s*from\s*['"]([^'"]+)['"]/g;
  let m;
  while ((m = re.exec(src))) {
    const kind = m[1],
      clause = m[2].trim(),
      spec = m[3];
    let names = null;
    if (clause === "*" || /^\*\s*as\s+\w+$/.test(clause)) names = "*";
    else {
      const braces = clause.match(/\{([\s\S]*)\}/);
      const list = [];
      if (braces)
        for (const part of braces[1].split(",")) {
          const t = part.replace(/^\s*type\s+/, "").trim();
          if (!t) continue;
          const parts = t.split(/\s+as\s+/).map((x) => x.trim());
          // import: nome do modulo = antes do 'as'; re-export: nome publicado = depois do 'as'
          list.push(kind === "export" && parts.length > 1 ? parts[1] : parts[0]);
        }
      // default/namespace import also means whole-module use
      const beforeBrace = clause
        .split("{")[0]
        .replace(/^type\s+/, "")
        .trim()
        .replace(/,$/, "")
        .trim();
      if (beforeBrace && kind === "import") list.push("default");
      names = list;
    }
    refs.push({ kind, spec, names, isReExport: kind === "export" });
  }
  // bare + dynamic + require => whole module
  for (const re2 of [
    /(?:^|[\s;})])import\s*['"]([^'"]+)['"]/g,
    /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ]) {
    re2.lastIndex = 0;
    let k;
    while ((k = re2.exec(src)))
      refs.push({ kind: "import", spec: k[1], names: "*", isReExport: false });
  }
  return refs;
}

const outside = new Set();
const refsOf = new Map(allFiles.map((f) => [f, parseModuleRefs(code.get(f))]));
const getRefs = (f) => {
  if (!refsOf.has(f)) {
    if (!code.has(f)) code.set(f, fs.readFileSync(f, "utf8"));
    refsOf.set(f, parseModuleRefs(code.get(f)));
    outside.add(f);
  }
  return refsOf.get(f);
};

// barrel = index file whose statements are (almost) all re-exports
const isBarrel = (f) => {
  if (!/[\\/]index\.(ts|tsx|js|jsx)$/.test(f)) return false;
  const body = code
    .get(f)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .trim();
  const lines = body.split("\n").filter((l) => l.trim());
  const reexp = lines.filter((l) => /from\s*['"]/.test(l)).length;
  return (
    reexp > 0 && !/(?:^|\n)\s*(?:export\s+)?(?:function|class|const\s+\w+\s*=\s*\()/.test(body)
  );
};
const barrels = new Set(allFiles.filter(isBarrel));

// which symbols are requested from each barrel by NON-barrel importers
const requested = new Map(); // barrelFile -> Set(names) or '*'
for (const f of allFiles) {
  for (const r of getRefs(f)) {
    const t = resolve(r.spec, f);
    if (!t || !barrels.has(t) || t === f) continue;
    if (!requested.has(t)) requested.set(t, new Set());
    const s = requested.get(t);
    if (r.names === "*") s.add("*");
    else for (const n of r.names) s.add(n);
  }
}

// what each barrel re-export statement provides
function barrelEdges(f) {
  const out = [];
  for (const r of getRefs(f)) {
    if (!r.isReExport) {
      const t = resolve(r.spec, f);
      if (t) out.push({ t, names: "*" });
      continue;
    }
    const t = resolve(r.spec, f);
    if (!t) continue;
    out.push({ t, names: r.names });
  }
  return out;
}

const plainEdges = (f) => {
  const s = new Set();
  for (const r of getRefs(f)) {
    const t = resolve(r.spec, f);
    if (t) s.add(t);
  }
  return s;
};

function neighbours(f) {
  if (!barrels.has(f)) return [...plainEdges(f)];
  const req = requested.get(f);
  const out = [];
  for (const { t, names } of barrelEdges(f)) {
    if (!req) continue; // barrel nobody imports => dead passthrough
    if (req.has("*") || names === "*") {
      out.push(t);
      continue;
    }
    const provided = names === null ? [] : names;
    // export * from './x' -> names captured as [] (no braces); treat as needed if any unmatched request
    if (provided.length === 0) {
      out.push(t);
      continue;
    }
    if (provided.some((n) => req.has(n))) out.push(t);
  }
  return out;
}

const entries = ["src/main.tsx", "src/test/setup.ts"]
  .map((p) => path.join(ROOT, p))
  .filter(fs.existsSync);
const testFiles = allFiles.filter(
  (f) => /\.(test|spec)\.(ts|tsx)$/.test(f) || /\.stories\./.test(f),
);

function reach(seeds) {
  const seen = new Set();
  const q = [...seeds];
  while (q.length) {
    const f = q.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    for (const d of neighbours(f)) if (!seen.has(d)) q.push(d);
  }
  return seen;
}
const prod = reach(entries);
const withTests = reach([...entries, ...testFiles]);

const hasExport = (f) => /(^|\n)\s*export\s/.test(code.get(f));
const orphans = allFiles.filter(
  (f) => !prod.has(f) && !testFiles.includes(f) && hasExport(f) && !f.endsWith(".d.ts"),
);
const onlyTest = orphans.filter((f) => withTests.has(f));

const byFolder = {};
for (const f of orphans) {
  const d = path.dirname(rel(f));
  byFolder[d] = (byFolder[d] || 0) + 1;
}

const out = {
  totals: {
    srcFiles: allFiles.length,
    testFiles: testFiles.length,
    reachableProd: prod.size,
    reachableWithTests: withTests.size,
    orphans: orphans.length,
    orphansUsedOnlyByTests: onlyTest.length,
  },
  byFolder,
  barrels: [...barrels].map(rel).sort(),
  barrelsNobodyImports: [...barrels]
    .filter((b) => !requested.has(b))
    .map(rel)
    .sort(),
  orphans: orphans.map(rel).sort(),
  orphansUsedOnlyByTests: onlyTest.map(rel).sort(),
  outsideSrcTouched: [...outside].map(rel).sort(),
};
console.log(JSON.stringify(out.totals, null, 2));
console.log("\n--- barrels que ninguem importa ---");
console.log(out.barrelsNobodyImports.join("\n"));
console.log("\n--- orfaos (" + orphans.length + ") ---");
console.log(out.orphans.join("\n"));
console.log("\n--- so usados por teste ---");
console.log(out.orphansUsedOnlyByTests.join("\n"));

/**
 * Orfaos tolerados, com o motivo de cada grupo. Qualquer orfao fora desta lista
 * reprova `node scripts/scan-orfaos.mjs --gate`, que e um gate do CI.
 *
 * Para tirar um arquivo daqui: ligue-o ao sistema ou remova-o. Para botar um novo,
 * explique na PR por que ele nasce sem consumidor.
 */
const ORFAOS_PERMITIDOS = [
  // Primitivos do shadcn vendorizados pelo template (commit 732c726a) e
  // gerenciados por components.json: o CLI do shadcn os reinstala.
  "src/components/ui/chart.tsx",
  "src/components/ui/form.tsx",
  // Barrel publico de feature, exigido por docs/adr/0003-feature-folders.md:19.
  // Re-export em index nao conta como uso, entao barrel sem consumidor e esperado.
  "src/features/audit/index.ts",
  "src/features/clients/index.ts",
  "src/features/integrations/index.ts",
  "src/features/organization/index.ts",
  "src/features/video/index.ts",
  // Exportacao de lista saiu das telas (regra do dono, tarefa 211/PM-E144:
  // nada de exportar, baixar ou copiar em massa). As funcoes seguem no repo,
  // sem consumidor, para nao se perder trabalho — ver
  // docs/pendencias/_exportar-excluir-2026-12-26.md.
  "src/features/audit/hooks/use-audit-export.ts",
  "src/features/audit/lib/audit-csv.ts",
  "src/features/dam/components/ExportMenu.tsx",
  "src/features/dam/components/LibraryExportMenu.tsx",
  "src/features/dam/components/ColumnsDialog.tsx",
  "src/features/dam/components/CsvColumnsDialog.tsx",
  "src/features/dam/lib/asset-export.ts",
  "src/features/dam/lib/asset-pdf.ts",
  "src/features/dam/lib/fetch-all-filtered-assets.ts",
];

if (process.argv.includes("--gate")) {
  const sumiram = ORFAOS_PERMITIDOS.filter((f) => !out.orphans.includes(f));
  // Tolerado que nao e mais orfao sai do conjunto ANTES de classificar os orfaos:
  // assim, se ele reaparecer orfao um dia, cai em ORFAO NOVO e reprova.
  const permitidos = new Set(ORFAOS_PERMITIDOS.filter((f) => !sumiram.includes(f)));
  const novos = out.orphans.filter((f) => !permitidos.has(f));
  // A lista apodrece para o outro lado: um arquivo que voltou a ter consumidor
  // continua tolerado e, se um dia ficar orfao de novo, o gate aprova calado. Por
  // isso o tolerado que "sumiu" sai do conjunto de permitidos: se ele reaparecer
  // orfao, cai em ORFAO NOVO e reprova. Hoje todos os 7 ja estao ligados, entao
  // sobra apenas o aviso para tirar as linhas mortas da lista.
  if (sumiram.length) {
    console.log(
      "\n--- nao sao mais orfaos, ja podem sair de ORFAOS_PERMITIDOS (" + sumiram.length + ") ---",
    );
    console.log(sumiram.join("\n"));
  }
  if (novos.length) {
    console.error("\n--- ORFAO NOVO (" + novos.length + ") ---");
    console.error(novos.join("\n"));
    console.error(
      "\nArquivo de src/ que exporta algo e nao e alcancavel a partir de src/main.tsx." +
        "\nLigue-o ao sistema, remova-o, ou justifique em ORFAOS_PERMITIDOS de scripts/scan-orfaos.mjs.",
    );
    process.exit(1);
  }
  console.log("\nGate de orfaos: ok — nenhum orfao fora da lista permitida.");
}
