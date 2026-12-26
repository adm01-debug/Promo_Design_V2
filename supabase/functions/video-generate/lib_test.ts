/**
 * Testes das regras puras do provedor de vídeo.
 * Sem rede: só as traduções app <-> provedor <-> banco.
 */
import { assertEquals, assertStrictEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

import {
  INVALID_JSON,
  INVALID_JSON_STATUS,
  VALIDATION_FAILED,
  VALIDATION_STATUS,
  parseJsonBody,
} from "../_shared/validation.ts";

import {
  BodySchema,
  buildVideoRequest,
  describeTerminalError,
  mapProviderStatus,
  resolveProviderAspectRatio,
  resolveProviderDuration,
  videoStoragePath,
} from "./lib.ts";

// -- aspect ratio ------------------------------------------------------
// Nenhum modelo do catálogo aceita 4:5; 3:4 é o retrato suportado mais próximo.
Deno.test("resolveProviderAspectRatio mapeia 4:5 para 3:4", () => {
  assertStrictEquals(resolveProviderAspectRatio("4:5"), "3:4");
});

Deno.test("resolveProviderAspectRatio preserva os ratios suportados", () => {
  assertStrictEquals(resolveProviderAspectRatio("9:16"), "9:16");
  assertStrictEquals(resolveProviderAspectRatio("16:9"), "16:9");
  assertStrictEquals(resolveProviderAspectRatio("1:1"), "1:1");
});

// -- duração -----------------------------------------------------------
Deno.test("resolveProviderDuration mantém 5 e 10", () => {
  assertStrictEquals(resolveProviderDuration(5), 5);
  assertStrictEquals(resolveProviderDuration(10), 10);
});

Deno.test("resolveProviderDuration respeita o limite de 2s a 30s do modelo", () => {
  assertStrictEquals(resolveProviderDuration(1), 2);
  assertStrictEquals(resolveProviderDuration(45), 30);
});

// -- corpo do request --------------------------------------------------
Deno.test("buildVideoRequest monta o payload mínimo sem frames", () => {
  const body = buildVideoRequest({
    model: "alibaba/wan-3.0",
    prompt: "product rotating on a white pedestal",
    aspectRatio: "9:16",
    duration: 5,
  });
  assertEquals(body, {
    model: "alibaba/wan-3.0",
    prompt: "product rotating on a white pedestal",
    duration: 5,
    resolution: "720p",
    aspect_ratio: "9:16",
  });
  // frame_images vazio faria alguns provedores rejeitarem o request.
  assertEquals("frame_images" in body, false);
});

Deno.test("buildVideoRequest envia first_frame e last_frame na ordem certa", () => {
  const body = buildVideoRequest({
    model: "alibaba/wan-3.0",
    prompt: "smooth dolly-in on the product",
    aspectRatio: "4:5",
    duration: 10,
    startFrameUrl: "https://cdn.example.com/start.png",
    endFrameUrl: "https://cdn.example.com/end.png",
  });
  assertStrictEquals(body.aspect_ratio, "3:4");
  assertEquals(body.frame_images, [
    {
      type: "image_url",
      image_url: { url: "https://cdn.example.com/start.png" },
      frame_type: "first_frame",
    },
    {
      type: "image_url",
      image_url: { url: "https://cdn.example.com/end.png" },
      frame_type: "last_frame",
    },
  ]);
});

Deno.test("buildVideoRequest com só o último frame não inventa um primeiro", () => {
  const body = buildVideoRequest({
    model: "alibaba/wan-3.0",
    prompt: "ending on the logo reveal",
    aspectRatio: "16:9",
    duration: 5,
    endFrameUrl: "https://cdn.example.com/end.png",
  });
  assertEquals(body.frame_images?.length, 1);
  assertStrictEquals(body.frame_images?.[0].frame_type, "last_frame");
});

// -- status do provedor ------------------------------------------------
Deno.test("mapProviderStatus traduz os estados não terminais para generating", () => {
  assertStrictEquals(mapProviderStatus("pending"), "generating");
  assertStrictEquals(mapProviderStatus("in_progress"), "generating");
});

Deno.test("mapProviderStatus traduz completed para ready, não completed", () => {
  // O enum public.video_job_status não tem 'completed'.
  assertStrictEquals(mapProviderStatus("completed"), "ready");
});

Deno.test("mapProviderStatus trata cancelled, failed e expired", () => {
  assertStrictEquals(mapProviderStatus("cancelled"), "cancelled");
  assertStrictEquals(mapProviderStatus("failed"), "failed");
  assertStrictEquals(mapProviderStatus("expired"), "failed");
});

Deno.test("mapProviderStatus devolve null para status desconhecido", () => {
  // null => o chamador mantém o estado atual em vez de inventar um terminal.
  assertStrictEquals(mapProviderStatus("weird_new_state"), null);
});

// -- mensagens de erro -------------------------------------------------
Deno.test("describeTerminalError prioriza o detalhe do provedor", () => {
  assertStrictEquals(describeTerminalError("failed", "quota exceeded"), "quota exceeded");
});

Deno.test("describeTerminalError nunca devolve vazio (trigger exige error_message)", () => {
  for (const status of ["failed", "expired", "cancelled"]) {
    const msg = describeTerminalError(status, undefined);
    assertEquals(msg.trim().length > 0, true);
  }
  // string só com espaços também não pode passar.
  assertEquals(describeTerminalError("failed", "   ").trim().length > 0, true);
});

// -- storage -----------------------------------------------------------
Deno.test("videoStoragePath usa organização/video.mp4 no bucket privado", () => {
  assertStrictEquals(
    videoStoragePath(
      "11111111-1111-1111-1111-111111111111",
      "22222222-2222-2222-2222-222222222222",
    ),
    "11111111-1111-1111-1111-111111111111/22222222-2222-2222-2222-222222222222.mp4",
  );
});

// -- contrato do payload -----------------------------------------------
// Erro de validacao devolve o envelope unico de _shared/validation.ts: 422
// VALIDATION_FAILED com `fields`, 400 INVALID_JSON quando o corpo nem JSON e.
// Antes o index.ts mandava `{ error: parsed.error.flatten() }` — objeto, que
// src/lib/functions-client.ts descarta por so aceitar `error` string.

const REQUEST_ID = "req-video-generate-test";
const ORG_ID = "11111111-1111-1111-1111-111111111111";
const VIDEO_ID = "22222222-2222-2222-2222-222222222222";

function postRequest(body: string): Request {
  return new Request("http://localhost/video-generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

function parse(payload: unknown) {
  return parseJsonBody(postRequest(JSON.stringify(payload)), BodySchema, REQUEST_ID);
}

const validEnqueue = {
  action: "enqueue",
  organizationId: ORG_ID,
  name: "Vídeo do produto",
  prompt: "product rotating on a white pedestal",
  aspectRatio: "9:16",
  duration: 5,
};

Deno.test("BodySchema aceita um enqueue valido", async () => {
  const parsed = await parse(validEnqueue);
  assertEquals(parsed.ok, true);
  if (!parsed.ok) return;
  assertEquals(parsed.data.action, "enqueue");
  // motionPresets tem default([]) — o handler insere o array sem checar.
  assertEquals(parsed.data.action === "enqueue" ? parsed.data.motionPresets : null, []);
});

Deno.test("BodySchema aceita status e cancel por videoId", async () => {
  for (const action of ["status", "cancel"]) {
    const parsed = await parse({ action, videoId: VIDEO_ID });
    assertEquals(parsed.ok, true);
  }
});

Deno.test("campo obrigatorio ausente -> 422 VALIDATION_FAILED citando o campo", async () => {
  const { prompt: _omitido, ...semPrompt } = validEnqueue;
  const parsed = await parse(semPrompt);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(parsed.body.fields.map((f) => f.field).includes("prompt"), true);
});

Deno.test("tipo incorreto -> 422 invalid_type no campo certo", async () => {
  const parsed = await parse({ ...validEnqueue, name: 42 });
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  const campo = parsed.body.fields.find((f) => f.field === "name");
  assertEquals(campo?.code, "invalid_type");
});

Deno.test("valores vazios -> 422 too_small (string em branco e prompt curto)", async () => {
  // name vira "" depois do trim; prompt tem min(10).
  const parsed = await parse({ ...validEnqueue, name: "   ", prompt: "curto" });
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.fields.find((f) => f.field === "name")?.code, "too_small");
  assertEquals(parsed.body.fields.find((f) => f.field === "prompt")?.code, "too_small");
});

Deno.test("motionPresets com item vazio -> 422 too_small no indice", async () => {
  const parsed = await parse({ ...validEnqueue, motionPresets: ["  "] });
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.body.fields[0].field, "motionPresets.0");
  assertEquals(parsed.body.fields[0].code, "too_small");
});

Deno.test("discriminador errado -> 422 apontando action", async () => {
  // action fora de enqueue/status/cancel: o discriminatedUnion reprova em `action`.
  const parsed = await parse({ action: "explodir", videoId: VIDEO_ID });
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(parsed.body.fields[0].field, "action");
});

Deno.test("characterRef invalido -> 422 com o caminho aninhado completo", async () => {
  const parsed = await parse({
    ...validEnqueue,
    characterRef: { label: "Mascote", avatar: 7 },
  });
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  // `fields` precisa trazer o caminho inteiro, nao so "characterRef".
  const campo = parsed.body.fields.find((f) => f.field === "characterRef.avatar");
  assertEquals(campo?.code, "invalid_type");
});

Deno.test("corpo que nao e JSON -> 400 INVALID_JSON no campo body", async () => {
  const parsed = await parseJsonBody(postRequest("<nao-e-json>"), BodySchema, REQUEST_ID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, INVALID_JSON_STATUS);
  assertEquals(parsed.status, 400);
  assertEquals(parsed.body.code, INVALID_JSON);
  assertEquals(
    parsed.body.fields.map((f) => f.field),
    ["body"],
  );
});

Deno.test("corpo de erro tem exatamente as chaves do contrato e `error` string", async () => {
  const parsed = await parse({ action: "status", videoId: "nao-e-uuid" });
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(Object.keys(parsed.body).sort(), [
    "code",
    "error",
    "fields",
    "message",
    "requestId",
  ]);
  assertEquals(typeof parsed.body.error, "string");
  // o front so mostra `body.error` quando e string: tem que espelhar `message`.
  assertEquals(parsed.body.error, parsed.body.message);
  assertEquals(parsed.body.requestId, REQUEST_ID);
});
