/**
 * Teste de carga e estresse das Edge Functions (Freight-Quest / Promo Design V2).
 *
 * Mede latencia e estabilidade com requisicoes concorrentes e **reprova** (saida 1)
 * quando a funcao nao aguenta a carga. Antes so imprimia aviso e saia com 0, entao
 * o job `Load tests` do CI era verde mesmo com todas as requisicoes falhando.
 *
 * Variaveis de ambiente:
 *   SUPABASE_URL              base do projeto (sem `/functions/v1`). Padrao: local.
 *   SUPABASE_ANON_KEY         chave publica (apikey do login).
 *   SUPABASE_EMAIL            usuario de teste: o Bearer passa a ser o token dele.
 *   SUPABASE_PASSWORD         senha do usuario de teste.
 *   LOAD_TEST_ALLOW_PROD=1    obrigatorio para mirar host que nao seja local.
 *   LOAD_TEST_CONCURRENCY     requisicoes simultaneas (padrao 50).
 *   LOAD_TEST_TOTAL           requisicoes por funcao (padrao 500).
 *   LOAD_TEST_MAX_ERROR_RATE  fracao de falha tolerada, 0..1 (padrao 0.01).
 *   LOAD_TEST_MAX_P95_MS      p95 de latencia tolerado em ms (padrao 5000).
 *   LOAD_TEST_FUNCTIONS       lista separada por virgula; padrao `mockup-ai,asset-ocr`.
 *   LOAD_TEST_ASSET_ID        id real em `assets` que o asset-ocr pode ler. Sem ele a
 *                             funcao e pulada (uuid inventado so produz 404).
 *
 * Guarda de producao: sem `LOAD_TEST_ALLOW_PROD=1` o script recusa qualquer host
 * que nao seja localhost/127.0.0.1/::1. Um `SUPABASE_URL` de producao exportado no
 * shell nao vira 500 requisicoes reais por acidente.
 *
 * Uso: `npm run test:load` (local) ou `LOAD_TEST_ALLOW_PROD=1 npm run test:load`.
 */

import { randomUUID } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";

const HOSTS_LOCAIS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "0.0.0.0"]);

function inteiroDaEnv(nome, padrao, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
  const bruto = process.env[nome];
  if (bruto === undefined || bruto === "") return padrao;
  const n = Number.parseInt(bruto, 10);
  if (!Number.isFinite(n) || n < min || n > max) {
    throw new Error(`${nome} invalido: ${JSON.stringify(bruto)} (esperado inteiro ${min}..${max})`);
  }
  return n;
}

function fracaoDaEnv(nome, padrao) {
  const bruto = process.env[nome];
  if (bruto === undefined || bruto === "") return padrao;
  const n = Number.parseFloat(bruto);
  if (!Number.isFinite(n) || n < 0 || n > 1) {
    throw new Error(`${nome} invalido: ${JSON.stringify(bruto)} (esperado 0..1)`);
  }
  return n;
}

/** Base das functions. Devolve `{ base, local }` ja normalizada e sem barra final. */
export function resolverBase(env = process.env) {
  const bruta = (env.SUPABASE_URL || "").trim();
  const base = bruta
    ? `${bruta.replace(/\/+$/, "")}/functions/v1`
    : "http://localhost:54321/functions/v1";
  let host;
  try {
    host = new URL(base).hostname;
  } catch {
    throw new Error(`SUPABASE_URL nao e uma URL valida: ${JSON.stringify(bruta)}`);
  }
  return { base, host, local: HOSTS_LOCAIS.has(host) };
}

/** Percentil por interpolacao mais proxima. Lista vazia devolve 0. */
export function percentil(valores, p) {
  if (!valores.length) return 0;
  const ordenado = [...valores].sort((a, b) => a - b);
  const indice = Math.min(
    ordenado.length - 1,
    Math.max(0, Math.ceil((p / 100) * ordenado.length) - 1),
  );
  return ordenado[indice];
}

/** Conta status e resume os numeros que decidem aprovacao. */
export function resumir(resultados) {
  const duracoes = resultados.map((r) => r.duration);
  const statusCodes = {};
  for (const r of resultados) statusCodes[r.status] = (statusCodes[r.status] || 0) + 1;
  const total = resultados.length;
  const sucesso = resultados.filter((r) => r.ok).length;
  return {
    total,
    sucesso,
    falha: total - sucesso,
    taxaErro: total ? (total - sucesso) / total : 0,
    media: duracoes.reduce((a, b) => a + b, 0) / (total || 1),
    p50: percentil(duracoes, 50),
    p95: percentil(duracoes, 95),
    max: duracoes.length ? Math.max(...duracoes) : 0,
    min: duracoes.length ? Math.min(...duracoes) : 0,
    statusCodes,
  };
}

/** Regras de reprovacao. Lista vazia = aprovado. */
export function avaliar(resumo, limites) {
  const problemas = [];
  if (resumo.total === 0) problemas.push("nenhuma requisicao executada");
  if (resumo.taxaErro > limites.maxErrorRate) {
    problemas.push(
      `taxa de erro ${(resumo.taxaErro * 100).toFixed(2)}% acima do limite ` +
        `${(limites.maxErrorRate * 100).toFixed(2)}%`,
    );
  }
  if (resumo.p95 > limites.maxP95Ms) {
    problemas.push(`p95 ${resumo.p95}ms acima do limite ${limites.maxP95Ms}ms`);
  }
  return problemas;
}

async function requisitar(base, token, functionName, body) {
  const inicio = Date.now();
  try {
    const res = await fetch(`${base}/${functionName}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "X-Request-Id": randomUUID(),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
    // O corpo precisa ser consumido para liberar a conexao.
    await res.text();
    return { status: res.status, duration: Date.now() - inicio, ok: res.ok };
  } catch (e) {
    return {
      status: 0,
      duration: Date.now() - inicio,
      ok: false,
      error: e?.name === "TimeoutError" ? "timeout" : (e?.message ?? String(e)),
    };
  }
}

export async function stressTest(functionName, payloadGenerator, opcoes) {
  const { base, token, concurrency, total } = opcoes;
  console.log(`--- Stress Testing ${functionName} ---`);
  console.log(`Concurrency: ${concurrency}, Total: ${total}`);

  const resultados = [];
  const lotes = Math.ceil(total / concurrency);

  for (let i = 0; i < lotes; i++) {
    const promises = [];
    for (let j = 0; j < concurrency; j++) {
      if (i * concurrency + j >= total) break;
      promises.push(requisitar(base, token, functionName, payloadGenerator()));
    }
    resultados.push(...(await Promise.all(promises)));
    process.stdout.write(".");
  }

  const resumo = resumir(resultados);
  console.log("\n--- Results ---");
  console.log(`Successful: ${resumo.sucesso}`);
  console.log(`Failed: ${resumo.falha}`);
  console.log(`Avg Latency: ${resumo.media.toFixed(2)}ms`);
  console.log(`p50: ${resumo.p50}ms  p95: ${resumo.p95}ms`);
  console.log(`Max Latency: ${resumo.max}ms`);
  console.log(`Min Latency: ${resumo.min}ms`);
  console.log(`Status Codes:`, resumo.statusCodes);

  const erros = resultados.filter((r) => r.error).map((r) => r.error);
  if (erros.length) {
    const porMotivo = erros.reduce((acc, e) => ({ ...acc, [e]: (acc[e] || 0) + 1 }), {});
    console.log(`Erros de transporte:`, porMotivo);
  }

  return resumo;
}

// Exportado para o teste conferir cada payload contra o schema de producao:
// foi um payload inventado aqui (`Math.random() * 100` chegando a 0.0x) que
// reprovou a main com 422 da mockup-ai em 29/12.
export const GERADORES = {
  "mockup-ai": () => ({
    action: "suggest-placement",
    productName: "Stress Test Product",
    templateId: "custom",
    // O schema de producao (`mockup-ai/lib.ts`) exige `min(0.1)`: `Math.random() * 100`
    // devolve 0.0x em ~0.1% das vezes e o 422 resultante reprovava a main por um
    // payload que o teste inventou. 0.1 + sorteio em [0, 199.9] fica dentro de
    // `min(0.1).max(200)` sem perder a variacao que o teste de carga quer.
    areaWidth: 0.1 + Math.random() * 199.9,
    areaHeight: 0.1 + Math.random() * 199.9,
  }),
  // asset-ocr valida `assets.id` no banco antes de qualquer IA e devolve 404 para
  // uuid inventado: sem um asset real (LOAD_TEST_ASSET_ID) nao ha o que medir.
  "asset-ocr": () => ({
    assetId: process.env.LOAD_TEST_ASSET_ID,
    filePath: process.env.LOAD_TEST_ASSET_PATH || "test.png",
    mimeType: "image/png",
  }),
};

async function login(base, email, password) {
  // `base` termina em `/functions/v1`; o login mora na raiz do projeto.
  const raiz = base.replace(/\/functions\/v1$/, "");
  const res = await fetch(`${raiz}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: process.env.SUPABASE_ANON_KEY ?? "" },
    body: JSON.stringify({ email, password }),
  }).catch((e) => e);
  if (res instanceof Error) {
    throw new Error(`login em ${raiz} falhou (${res.message}); nada foi enviado.`);
  }
  const dados = await res.json().catch(() => ({}));
  if (!res.ok || !dados.access_token) {
    throw new Error(`login falhou (${res.status} ${dados.error_description ?? dados.msg ?? ""})`);
  }
  return dados.access_token;
}

async function main() {
  // Sem alvo configurado nao existe Supabase local no runner da CI: bater em
  // localhost:54321 so produz "fetch failed" e reprova a main por motivo falso.
  if (!(process.env.SUPABASE_URL || "").trim()) {
    console.log("load-test: SUPABASE_URL nao configurada; nada para medir. PULADO (exit 0).");
    return;
  }
  const { base, host, local } = resolverBase();
  const permitirProducao = process.env.LOAD_TEST_ALLOW_PROD === "1";
  if (!local && !permitirProducao) {
    throw new Error(
      `host ${host} nao e local. Teste de carga derruba funcao de verdade; ` +
        `para mirar esse host exporte LOAD_TEST_ALLOW_PROD=1. Nada foi enviado.`,
    );
  }

  const concurrency = inteiroDaEnv("LOAD_TEST_CONCURRENCY", 50);
  const total = inteiroDaEnv("LOAD_TEST_TOTAL", 500);
  const limites = {
    maxErrorRate: fracaoDaEnv("LOAD_TEST_MAX_ERROR_RATE", 0.01),
    maxP95Ms: inteiroDaEnv("LOAD_TEST_MAX_P95_MS", 5000),
  };
  // `mockup-ai` e `asset-ocr` resolvem o usuario pelo Bearer (`auth.getUser()`).
  // A chave publica nao e um usuario: mandar ela como Bearer da 401 em todas as
  // requisicoes e o teste reprova por falta de login, nao por carga. Com
  // SUPABASE_EMAIL/SUPABASE_PASSWORD o script faz login e usa o token do usuario.
  const token = process.env.SUPABASE_EMAIL
    ? await login(base, process.env.SUPABASE_EMAIL, process.env.SUPABASE_PASSWORD || "")
    : (process.env.SUPABASE_ANON_KEY ?? "");
  if (!token) {
    console.log(
      "load-test: sem SUPABASE_EMAIL nem SUPABASE_ANON_KEY; nada para medir. PULADO (exit 0).",
    );
    return;
  }
  const nomes = (process.env.LOAD_TEST_FUNCTIONS || "mockup-ai,asset-ocr")
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean)
    .filter((n) => {
      if (n !== "asset-ocr" || process.env.LOAD_TEST_ASSET_ID) return true;
      console.log("load-test: asset-ocr pulado (defina LOAD_TEST_ASSET_ID com um asset real).");
      return false;
    });

  const desconhecidas = nomes.filter((n) => !(n in GERADORES));
  if (desconhecidas.length) {
    throw new Error(`funcao sem gerador de payload: ${desconhecidas.join(", ")}`);
  }

  console.log(`Alvo: ${base}${local ? "" : "  (PRODUCAO autorizada)"}`);
  console.log(
    `Limites: erro <= ${(limites.maxErrorRate * 100).toFixed(2)}% · p95 <= ${limites.maxP95Ms}ms`,
  );

  const problemas = [];
  for (const nome of nomes) {
    const resumo = await stressTest(nome, GERADORES[nome], { base, token, concurrency, total });
    for (const p of avaliar(resumo, limites)) problemas.push(`${nome}: ${p}`);
  }

  if (problemas.length) {
    console.error("\n--- REPROVADO ---");
    for (const p of problemas) console.error(`  ${p}`);
    process.exitCode = 1;
    return;
  }
  console.log("\n--- APROVADO --- todas as funcoes dentro dos limites.");
}

// So executa a carga quando chamado como programa; `import` do modulo nao dispara nada.
const executadoDiretamente = process.argv[1]
  ? pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
  : false;
if (executadoDiretamente) {
  main().catch((erro) => {
    console.error(`load-test: ${erro.message}`);
    process.exitCode = 1;
  });
}
