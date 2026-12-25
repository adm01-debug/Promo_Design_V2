// magic-up-jobs — testes de validação dos schemas de input da edge function.
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { z } from "https://esm.sh/zod@3.23.8";
import {
  INVALID_JSON,
  INVALID_JSON_STATUS,
  parseJsonBody,
  VALIDATION_FAILED,
  VALIDATION_STATUS,
} from "../_shared/validation.ts";

const STYLE_ENUM = z.union([
  z.enum([
    "premium",
    "lifestyle",
    "flatlay",
    "minimal",
    "corporate",
    "ecommerce",
    "social",
    "outdoor",
  ]),
  z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/, "slug inválido"),
]);

const EnqueueSchema = z.object({
  action: z.literal("enqueue"),
  organizationId: z.string().uuid(),
  prompt: z.string().trim().min(5).max(4000),
  stylePrompts: z.record(STYLE_ENUM, z.string().trim().min(5).max(4000)).optional(),
  productName: z.string().trim().max(300).nullable().optional(),
  productSku: z.string().trim().max(120).nullable().optional(),
  styles: z.array(STYLE_ENUM).min(1).max(8),
});

const ListSchema = z.object({
  action: z.literal("list"),
  organizationId: z.string().uuid(),
});

const CancelSchema = z.object({
  action: z.literal("cancel"),
  jobId: z.string().uuid(),
});

const BodySchema = z.discriminatedUnion("action", [EnqueueSchema, ListSchema, CancelSchema]);

Deno.test("magic-up-jobs - enqueue válido com 4 estilos", () => {
  const result = BodySchema.safeParse({
    action: "enqueue",
    organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    prompt: "Caneca premium para executivo com logo da empresa",
    productName: "Caneca Executiva",
    productSku: "CAN-001",
    styles: ["premium", "lifestyle", "flatlay", "minimal"],
  });
  assertEquals(result.success, true);
  if (result.success && result.data.action === "enqueue") {
    assertEquals(result.data.styles.length, 4);
  }
});

Deno.test("magic-up-jobs - enqueue rejeita prompt curto", () => {
  const result = BodySchema.safeParse({
    action: "enqueue",
    organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    prompt: "oi",
    styles: ["premium"],
  });
  assertEquals(result.success, false);
});

Deno.test("magic-up-jobs - enqueue rejeita sem estilos", () => {
  const result = BodySchema.safeParse({
    action: "enqueue",
    organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    prompt: "Uma caneca personalizada",
    styles: [],
  });
  assertEquals(result.success, false);
});

Deno.test("magic-up-jobs - enqueue rejeita mais de 8 estilos", () => {
  const result = BodySchema.safeParse({
    action: "enqueue",
    organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    prompt: "Uma caneca personalizada",
    styles: [
      "premium",
      "lifestyle",
      "flatlay",
      "minimal",
      "corporate",
      "ecommerce",
      "social",
      "outdoor",
      "premium",
    ],
  });
  assertEquals(result.success, false);
});

Deno.test("magic-up-jobs - enqueue aceita slug customizado", () => {
  const result = BodySchema.safeParse({
    action: "enqueue",
    organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    prompt: "Uma caneca personalizada",
    styles: ["natal-2026"],
  });
  assertEquals(result.success, true);
  if (result.success && result.data.action === "enqueue") {
    assertEquals(result.data.styles, ["natal-2026"]);
  }
});

Deno.test("magic-up-jobs - enqueue aceita slug customizado com numero inicial", () => {
  const result = BodySchema.safeParse({
    action: "enqueue",
    organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    prompt: "Uma caneca personalizada",
    styles: ["2026-black-friday"],
  });
  assertEquals(result.success, true);
});

Deno.test("magic-up-jobs - enqueue rejeita slug com maiuscula", () => {
  const result = BodySchema.safeParse({
    action: "enqueue",
    organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    prompt: "Uma caneca personalizada",
    styles: ["Natal-2026"],
  });
  assertEquals(result.success, false);
});

Deno.test("magic-up-jobs - enqueue rejeita slug com underline", () => {
  const result = BodySchema.safeParse({
    action: "enqueue",
    organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    prompt: "Uma caneca personalizada",
    styles: ["natal_2026"],
  });
  assertEquals(result.success, false);
});

Deno.test("magic-up-jobs - enqueue rejeita slug vazio", () => {
  const result = BodySchema.safeParse({
    action: "enqueue",
    organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    prompt: "Uma caneca personalizada",
    styles: [""],
  });
  assertEquals(result.success, false);
});

Deno.test("magic-up-jobs - enqueue rejeita estilo desconhecido", () => {
  const result = BodySchema.safeParse({
    action: "enqueue",
    organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    prompt: "Uma caneca personalizada",
    styles: [".invalid"],
  });
  assertEquals(result.success, false);
});

Deno.test("magic-up-jobs - list válido", () => {
  const result = BodySchema.safeParse({
    action: "list",
    organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
  });
  assertEquals(result.success, true);
});

Deno.test("magic-up-jobs - cancel válido", () => {
  const result = BodySchema.safeParse({
    action: "cancel",
    jobId: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
  });
  assertEquals(result.success, true);
});

Deno.test("magic-up-jobs - rejeita ação desconhecida", () => {
  const result = BodySchema.safeParse({ action: "delete-everything" });
  assertEquals(result.success, false);
});

Deno.test("magic-up-jobs - rejeita organizationId inválido", () => {
  const result = BodySchema.safeParse({
    action: "list",
    organizationId: "not-a-uuid",
  });
  assertEquals(result.success, false);
});

Deno.test("magic-up-jobs - prompt trimmado ainda válido", () => {
  const result = BodySchema.safeParse({
    action: "enqueue",
    organizationId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    prompt: "  Caneca com logo  ",
    styles: ["premium"],
  });
  assertEquals(result.success, true);
  if (result.success && result.data.action === "enqueue") {
    assert(result.data.prompt.length >= 5);
  }
});

// Regressão: sem OPENROUTER_API_KEY o handler precisa falhar, nunca enfileirar
// e marcar os jobs como `done` com imagem placeholder. Esse fallback existia e
// fazia a UI mostrar "Concluído" verde sem nenhuma arte gerada.
Deno.test("magic-up-jobs - sem provedor de IA falha em vez de fingir sucesso", async () => {
  const src = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  assert(
    src.includes("if (!apiKey) {") &&
      src.includes("aiNotConfiguredPayload()") &&
      src.includes("AI_NOT_CONFIGURED_STATUS"),
    "o handler deve responder 503 com code AI_NOT_CONFIGURED quando o provedor de IA não está configurado",
  );
  // A guarda precisa vir antes do enfileiramento, senão sobram jobs `queued` órfãos.
  assert(
    src.indexOf("if (!apiKey) {") < src.indexOf('rpc("enqueue_magic_up_jobs"'),
    "a checagem da chave deve preceder o enfileiramento",
  );
  assert(
    !src.includes("fallback determinístico"),
    "o fallback que marcava jobs como done sem imagem não pode voltar",
  );
});

// Regressão: `done` sem imagem é falso sucesso. O valor inicial de
// `resultImageUrl` já foi "/placeholder.svg", então qualquer caminho que
// marcasse `done` sem passar por generateImage gravava um artefato inexistente.
Deno.test("magic-up-jobs - job concluído só existe com imagem real", async () => {
  const src = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  assert(
    src.includes("let resultImageUrl: string | null = null;"),
    "resultImageUrl deve iniciar nulo, nunca com um placeholder",
  );
  assert(
    !src.includes('"/placeholder.svg"'),
    "o handler não pode gravar placeholder como resultado",
  );
});

// Regressao: o worker sobrescrevia o cancelamento do usuario. O update que
// coloca o job em `processing` era cego e o que grava o resultado tambem, entao
// cancelar durante a geracao (ate 90s) reaparecia como "Concluido" na tela.
Deno.test("magic-up-jobs - cancelamento vence o worker", async () => {
  const src = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  const flat = src.replace(/\s+/g, " ");
  assert(
    flat.includes('.eq("id", job.id) .eq("status", "queued") .select("id")'),
    "o claim do job deve exigir status queued, senao ressuscita job cancelado",
  );
  assert(
    flat.includes('.eq("id", job.id) .eq("status", "processing") .select("*")'),
    "a conclusao deve exigir status processing, senao sobrescreve cancelamento",
  );
});

// ---------------------------------------------------------------------------
// Contrato de erro de validacao (_shared/validation.ts).
// Antes esta function respondia 400 com `{ error: parsed.error.flatten() }` —
// objeto, que `src/lib/functions-client.ts` descarta porque so mostra
// `body.error` quando e string, e a tela caia na mensagem generica. Agora o
// payload invalido e 422/VALIDATION_FAILED com `fields`, e o corpo que nem JSON
// e vira 400/INVALID_JSON no campo `body`.
// ---------------------------------------------------------------------------

const RID = "rid-magic-up-jobs";
const ORG_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";

function post(body: string): Request {
  return new Request("https://edge.test/magic-up-jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

function parse(payload: unknown) {
  return parseJsonBody(post(JSON.stringify(payload)), BodySchema, RID);
}

Deno.test("contrato: enqueue valido passa pelo parseJsonBody", async () => {
  const r = await parse({
    action: "enqueue",
    organizationId: ORG_ID,
    prompt: "Caneca premium para executivo com logo",
    stylePrompts: { minimal: "Caneca minimalista sobre fundo claro" },
    styles: ["premium", "minimal"],
  });
  assert(r.ok);
  assertEquals(r.data.action, "enqueue");
});

Deno.test("contrato: campo obrigatorio ausente -> 422 VALIDATION_FAILED com o campo", async () => {
  const r = await parse({ action: "enqueue", organizationId: ORG_ID, styles: ["premium"] });
  assert(!r.ok);
  assertEquals(r.status, VALIDATION_STATUS);
  assertEquals(r.body.code, VALIDATION_FAILED);
  assert(
    r.body.fields.some((f) => f.field === "prompt"),
    "o campo ausente precisa aparecer em `fields`",
  );
});

Deno.test("contrato: tipo incorreto -> 422 com invalid_type no campo certo", async () => {
  const r = await parse({
    action: "enqueue",
    organizationId: ORG_ID,
    prompt: "Caneca premium para executivo",
    styles: "premium",
  });
  assert(!r.ok);
  assertEquals(r.status, VALIDATION_STATUS);
  const field = r.body.fields.find((f) => f.field === "styles");
  assertEquals(field?.code, "invalid_type");
});

Deno.test("contrato: prompt so com espacos -> 422 too_small", async () => {
  const r = await parse({
    action: "enqueue",
    organizationId: ORG_ID,
    prompt: "      ",
    styles: ["premium"],
  });
  assert(!r.ok);
  assertEquals(r.status, VALIDATION_STATUS);
  const field = r.body.fields.find((f) => f.field === "prompt");
  assertEquals(field?.code, "too_small");
});

Deno.test("contrato: styles vazio -> 422 too_small", async () => {
  const r = await parse({
    action: "enqueue",
    organizationId: ORG_ID,
    prompt: "Caneca premium para executivo",
    styles: [],
  });
  assert(!r.ok);
  const field = r.body.fields.find((f) => f.field === "styles");
  assertEquals(field?.code, "too_small");
});

// stylePrompts e z.record: o caminho do erro precisa chegar aninhado
// (`stylePrompts.minimal`), senao a tela nao sabe qual estilo reprovou.
Deno.test("contrato: stylePrompts com valor vazio -> 422 no caminho aninhado", async () => {
  const r = await parse({
    action: "enqueue",
    organizationId: ORG_ID,
    prompt: "Caneca premium para executivo",
    stylePrompts: { minimal: "   " },
    styles: ["minimal"],
  });
  assert(!r.ok);
  assertEquals(r.status, VALIDATION_STATUS);
  const field = r.body.fields.find((f) => f.field === "stylePrompts.minimal");
  assertEquals(field?.code, "too_small");
  assert(
    r.body.message.includes("stylePrompts.minimal"),
    "a mensagem legivel precisa citar o estilo que reprovou",
  );
});

Deno.test("contrato: corpo que nao e JSON -> 400 INVALID_JSON no campo body", async () => {
  const r = await parseJsonBody(post("{ nao-e-json"), BodySchema, RID);
  assert(!r.ok);
  assertEquals(r.status, INVALID_JSON_STATUS);
  assertEquals(r.body.code, INVALID_JSON);
  assertEquals(r.body.fields.length, 1);
  assertEquals(r.body.fields[0].field, "body");
});

Deno.test("contrato: envelope tem exatamente as chaves do contrato", async () => {
  const r = await parse({ action: "list", organizationId: "nao-e-uuid" });
  assert(!r.ok);
  assertEquals(Object.keys(r.body).sort(), ["code", "error", "fields", "message", "requestId"]);
  assertEquals(typeof r.body.error, "string");
  assertEquals(r.body.error, r.body.message);
  assertEquals(r.body.requestId, RID);
});

// Regressao: o handler precisa usar o envelope compartilhado, nao `flatten()`.
Deno.test("contrato: index.ts nao devolve mais objeto em `error`", async () => {
  const src = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  assert(
    !src.includes("parsed.error.flatten()"),
    "o 400 com `error` objeto nao pode voltar: o front descarta e mostra mensagem generica",
  );
  assert(
    src.includes("validationError(parsed.error, requestId)") && src.includes("VALIDATION_STATUS"),
    "payload invalido deve responder 422 com o envelope de validationError",
  );
  assert(
    src.includes("invalidJsonError(requestId)") && src.includes("INVALID_JSON_STATUS"),
    "corpo nao-JSON deve responder 400 com o envelope de invalidJsonError",
  );
});
