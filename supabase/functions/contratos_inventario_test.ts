/**
 * Guarda de inventario: nenhuma edge function pode ficar sem validacao de
 * contrato.
 *
 * Este teste nao exercita nenhum endpoint — ele varre as pastas de
 * `supabase/functions/` e reprova quando uma function nao valida o que recebe
 * (ou nao tem teste de contrato). Sem ele, "todos os endpoints validados" valia
 * so no dia do commit: a proxima function nasceria sem schema e ninguem veria.
 */
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const ROOT = new URL(".", import.meta.url).pathname;

/**
 * Functions que validam por outro caminho, com o motivo. Qualquer pasta fora
 * desta lista PRECISA importar `_shared/validation.ts`.
 */
const VALIDACAO_EXTERNA: Record<string, string> = {
  // Casca fina sobre o kit promo-tarefas (copia travada por hash em
  // .promo-tarefas.lock): quem valida o envelope e o contrato e o proprio kit,
  // em _shared/promo-tarefas/eventos.ts (EnvelopeSchema zod + 422 para
  // contrato_invalido/contrato_nao_registrado). Editar a copia aqui a
  // dessincroniza dos outros projetos que a usam.
  "eventos-inbox": "valida pelo kit promo-tarefas (EnvelopeSchema + modo de contrato)",
  "eventos-despachante": "nao recebe payload: so x-cron-secret; a fila vem do banco",
};

async function pastasDeFunction(): Promise<string[]> {
  const nomes: string[] = [];
  for await (const entry of Deno.readDir(ROOT)) {
    if (!entry.isDirectory) continue;
    if (entry.name.startsWith("_")) continue; // _shared
    try {
      await Deno.stat(`${ROOT}${entry.name}/index.ts`);
      nomes.push(entry.name);
    } catch {
      // pasta sem index.ts nao e uma function publicada
    }
  }
  return nomes.sort();
}

async function arquivosTs(pasta: string): Promise<string[]> {
  const out: string[] = [];
  for await (const entry of Deno.readDir(`${ROOT}${pasta}`)) {
    if (entry.isFile && entry.name.endsWith(".ts")) out.push(entry.name);
  }
  return out;
}

/** Tira comentarios e linhas de import: so sobra codigo e nome de teste. */
function semComentarios(texto: string): string {
  return texto
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .split("\n")
    .map((linha) => linha.replace(/\/\/.*$/, ""))
    .filter((linha) => !/^\s*import\b/.test(linha) && !/^\s*\*/.test(linha))
    .join("\n");
}

Deno.test("inventario: ha functions para auditar", async () => {
  const pastas = await pastasDeFunction();
  assertEquals(pastas.length > 0, true, "nenhuma pasta de edge function encontrada");
});

Deno.test("inventario: toda function valida o que recebe", async () => {
  const semValidacao: string[] = [];
  for (const pasta of await pastasDeFunction()) {
    if (pasta in VALIDACAO_EXTERNA) continue;
    const arquivos = await arquivosTs(pasta);
    let valida = false;
    for (const arquivo of arquivos) {
      if (arquivo.endsWith("_test.ts") || arquivo.endsWith(".test.ts")) continue;
      const src = await Deno.readTextFile(`${ROOT}${pasta}/${arquivo}`);
      if (src.includes("_shared/validation.ts")) {
        valida = true;
        break;
      }
    }
    if (!valida) semValidacao.push(pasta);
  }
  assertEquals(
    semValidacao,
    [],
    `function(s) sem validacao de contrato: ${semValidacao.join(", ")}. ` +
      `Use parseJsonBody/parseValue de _shared/validation.ts, ou documente o motivo em VALIDACAO_EXTERNA.`,
  );
});

Deno.test("inventario: toda function tem teste que o CI roda (*_test.ts)", async () => {
  // O CI roda `find supabase/functions -name "*_test.ts"`: arquivo com outro
  // sufixo (ex. `mockup-ai.test.ts`) existe mas nunca e executado.
  const semTeste: string[] = [];
  for (const pasta of await pastasDeFunction()) {
    const arquivos = await arquivosTs(pasta);
    const temTesteDoCi = arquivos.some((a) => a.endsWith("_test.ts"));
    const temTesteDoKit = pasta in VALIDACAO_EXTERNA; // o kit traz os proprios testes
    if (!temTesteDoCi && !temTesteDoKit) semTeste.push(pasta);
  }
  assertEquals(semTeste, [], `function(s) sem arquivo *_test.ts: ${semTeste.join(", ")}`);
});

Deno.test("inventario: a lista de excecoes nao cresce em silencio", async () => {
  // Cada excecao precisa de motivo escrito e de pasta que ainda existe.
  const pastas = await pastasDeFunction();
  for (const [pasta, motivo] of Object.entries(VALIDACAO_EXTERNA)) {
    assertEquals(pastas.includes(pasta), true, `excecao aponta para pasta inexistente: ${pasta}`);
    assertEquals(motivo.trim().length > 10, true, `excecao sem motivo escrito: ${pasta}`);
  }
  assertEquals(Object.keys(VALIDACAO_EXTERNA).length <= 2, true, "lista de excecoes cresceu");
});

/**
 * Resolve os imports relativos (`./x.ts`, `../y/z.ts`) de um arquivo, sem
 * executa-lo: so leitura de texto.
 */
async function importsRelativos(caminho: string): Promise<string[]> {
  const src = await Deno.readTextFile(caminho);
  const base = caminho.slice(0, caminho.lastIndexOf("/"));
  const encontrados: string[] = [];
  for (const m of src.matchAll(/from\s+["'](\.[^"']+)["']/g)) {
    const alvo = new URL(m[1], `file://${base}/`).pathname;
    encontrados.push(alvo);
  }
  return encontrados;
}

async function temImportNpm(caminho: string): Promise<boolean> {
  const src = await Deno.readTextFile(caminho);
  return /from\s+["']npm:/.test(src);
}

Deno.test("inventario: nenhum teste alcanca import `npm:` (quebra o CI)", async () => {
  // O CI roda `deno test` com `node_modules` instalado pelo `npm ci`. Nesse
  // modo o Deno resolve `npm:@supabase/supabase-js@2.112.4` pelo node_modules
  // e falha ("Could not find a matching package"), porque a versao instalada e
  // outra. Um teste que importe (direta ou indiretamente) um index.ts com
  // `npm:` derruba o gate inteiro — aconteceu com brand-guidelines-infer, e e
  // por isso que os schemas testaveis moram em lib.ts/contract.ts.
  const culpados: string[] = [];
  for await (const entry of Deno.readDir(ROOT)) {
    const pastas = entry.isDirectory && !entry.name.startsWith("_") ? [entry.name] : [];
    const arquivos: string[] = [];
    if (entry.isFile && entry.name.endsWith("_test.ts")) arquivos.push(`${ROOT}${entry.name}`);
    for (const pasta of pastas) {
      for await (const f of Deno.readDir(`${ROOT}${pasta}`)) {
        if (f.isFile && f.name.endsWith("_test.ts")) arquivos.push(`${ROOT}${pasta}/${f.name}`);
      }
    }
    for (const teste of arquivos) {
      const vistos = new Set<string>();
      const fila = [teste];
      while (fila.length > 0) {
        const atual = fila.pop()!;
        if (vistos.has(atual)) continue;
        vistos.add(atual);
        try {
          if (atual !== teste && (await temImportNpm(atual))) {
            culpados.push(`${teste.replace(ROOT, "")} -> ${atual.replace(ROOT, "")}`);
            break;
          }
          fila.push(...(await importsRelativos(atual)));
        } catch {
          // arquivo fora do alcance (ex.: caminho gerado) — ignorado
        }
      }
    }
  }
  assertEquals(
    culpados,
    [],
    `teste(s) alcancando import npm: ${culpados.join("; ")}. ` +
      `Mova o schema para lib.ts/contract.ts e importe de la.`,
  );
});

/**
 * Functions sem payload de entrada: os tres casos de contrato nao se aplicam.
 * Precisa estar em VALIDACAO_EXTERNA tambem (com o motivo).
 */
const SEM_PAYLOAD = ["eventos-despachante"];

/** Os tres casos que todo endpoint com payload precisa cobrir. */
const CASOS_DE_CONTRATO: Array<{ nome: string; marca: RegExp }> = [
  { nome: "campo ausente", marca: /ausente|obrigatori|missing|required/i },
  {
    nome: "tipo incorreto",
    marca: /tipo incorreto|invalid_type|nao e objeto|non-object|tipo errado/i,
  },
  { nome: "valor vazio", marca: /vazi|too_small|empty|em branco/i },
];

Deno.test(
  "inventario: todo endpoint cobre campo ausente, tipo incorreto e valor vazio",
  async () => {
    // Evidencia duravel do pedido: nao basta ter schema, o teste da function
    // precisa exercitar as tres classes de payload invalido. Varre o texto dos
    // *_test.ts da pasta (nomes de teste e asserts).
    const faltando: string[] = [];
    for (const pasta of await pastasDeFunction()) {
      if (SEM_PAYLOAD.includes(pasta)) continue;
      let texto = "";
      for (const arquivo of (await arquivosTs(pasta)).filter((a) => a.endsWith("_test.ts"))) {
        texto += await Deno.readTextFile(`${ROOT}${pasta}/${arquivo}`);
      }
      // Pastas vendorizadas (.promo-tarefas.lock) nao aceitam arquivo novo: o
      // teste de contrato delas mora na raiz, como `<pasta>-contrato_test.ts`.
      for await (const entry of Deno.readDir(ROOT)) {
        if (!entry.isFile || !entry.name.endsWith("_test.ts")) continue;
        if (!entry.name.startsWith(`${pasta}-`)) continue;
        texto += await Deno.readTextFile(`${ROOT}${entry.name}`);
      }
      // Comentario e linha de import nao sao evidencia: antes um cabecalho
      // "cobre campo ausente, tipo incorreto e valor vazio" bastava para a
      // guarda passar mesmo sem nenhuma assercao.
      const codigo = semComentarios(texto);
      for (const caso of CASOS_DE_CONTRATO) {
        if (!caso.marca.test(codigo)) faltando.push(`${pasta}: ${caso.nome}`);
      }
    }
    assertEquals(
      faltando,
      [],
      `endpoint(s) sem caso de contrato: ${faltando.join("; ")}. ` +
        `Cada function precisa de teste para campo ausente, tipo incorreto e valor vazio.`,
    );
  },
);

Deno.test("inventario: `SEM_PAYLOAD` so vale para excecao documentada", async () => {
  const pastas = await pastasDeFunction();
  for (const pasta of SEM_PAYLOAD) {
    assertEquals(
      pastas.includes(pasta),
      true,
      `SEM_PAYLOAD aponta para pasta inexistente: ${pasta}`,
    );
    assertEquals(
      pasta in VALIDACAO_EXTERNA,
      true,
      `${pasta} precisa de motivo em VALIDACAO_EXTERNA`,
    );
  }
  assertEquals(SEM_PAYLOAD.length <= 1, true, "lista SEM_PAYLOAD cresceu");
});

// ---------------------------------------------------------------------------
// Guarda 6: UM leitor para o 422 de qualquer endpoint.
//
// O projeto tem tres GRAFIAS de corpo (ingles plano, envelope do bridge, PT-BR do
// kit travado), mas um unico FORMATO: codigo, mensagem e lista de campos.
// `readContractError` e o leitor; este teste prova que ele serve as tres, com
// corpos reais produzidos pelos proprios construtores de cada endpoint.
// ---------------------------------------------------------------------------

Deno.test("inventario: readContractError le o 422 das tres grafias do projeto", async () => {
  const { readContractError, contractError, VALIDATION_FAILED } =
    await import("./_shared/validation.ts");
  const { bridgeInvalidPayload } = await import("./external-db-bridge/contract.ts");

  // 1. As 12 functions de `_shared/validation.ts`.
  const padrao = contractError(
    VALIDATION_FAILED,
    "Dados invalidos em: prompt",
    [{ field: "prompt", code: "too_small", message: "texto vazio" }],
    "req-1",
  );
  const lidoPadrao = readContractError(padrao);
  assertEquals(lidoPadrao?.code, VALIDATION_FAILED);
  assertEquals(lidoPadrao?.fields, [
    { field: "prompt", code: "too_small", message: "texto vazio" },
  ]);

  // 2. O `external-db-bridge`, com o envelope publicado intacto.
  const bridge = bridgeInvalidPayload("Payload does not match the bridge contract", [
    { field: "action", code: "invalid_enum_value", message: "acao desconhecida" },
  ]).body as Record<string, unknown>;
  const lidoBridge = readContractError(bridge);
  assertEquals(lidoBridge?.code, "INVALID_PAYLOAD");
  assertEquals(lidoBridge?.fields, [
    { field: "action", code: "invalid_enum_value", message: "acao desconhecida" },
  ]);
  // O envelope de quem ja integra nao mudou.
  assertEquals(bridge.success, false);
  assertEquals((bridge.error as Record<string, unknown>).code, "INVALID_PAYLOAD");

  // 3. O `eventos-inbox`: mesmas chaves em PT-BR, vindas do kit travado.
  const { respostaDeValidacao } = await import("./_shared/promo-tarefas/validacao.ts");
  const kit = await respostaDeValidacao("tipo_invalido", [
    { campo: "tipo", motivo: "vazio" as const, mensagem: "valor vazio" },
  ]).json();
  const lidoKit = readContractError(kit);
  assertEquals(lidoKit?.code, "tipo_invalido");
  assertEquals(lidoKit?.fields, [{ field: "tipo", code: "vazio", message: "valor vazio" }]);

  // Corpo que nao e recusa de validacao nao vira falso positivo.
  assertEquals(readContractError({ ok: true, repetido: false }), null);
  assertEquals(readContractError("nao-e-objeto"), null);
});
