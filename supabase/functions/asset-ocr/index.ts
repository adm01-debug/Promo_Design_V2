import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { z } from "https://esm.sh/zod@3.23.8";
import {
  AI_MODELS,
  AI_NOT_CONFIGURED_STATUS,
  AI_TEXT_COMPLETIONS_URL,
  AI_TEXT_DEFAULTS,
  aiHeaders,
  aiNotConfiguredPayload,
  getAiTextApiKey,
} from "../_shared/ai.ts";
import { corsPreflight } from "../_shared/cors.ts";
import { jsonHeadersWithRequestId, resolveRequestId } from "../_shared/request-id.ts";

import { createLogger, logger as rootLogger } from "../_shared/logger.ts";
const BodySchema = z.object({
  assetId: z.string().uuid(),
  filePath: z.string().min(1),
  mimeType: z.string().min(1),
});

function jsonResponse(data: unknown, status = 200, req?: Request) {
  const headers = req
    ? jsonHeadersWithRequestId(req, resolveRequestId(req))
    : { "Access-Control-Allow-Origin": "*" };
  return new Response(JSON.stringify(data), {
    status,
    headers,
  });
}

/**
 * Exponential backoff fetch
 */
async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  maxRetries = 3,
): Promise<Response> {
  let lastError: Error | null = null;
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, options);
      // Retry on 5xx or 429
      if (response.ok || (response.status < 500 && response.status !== 429)) {
        return response;
      }
      rootLogger.warn("fetch attempt failed", { attempt: i + 1, status: response.status });
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      rootLogger.warn("fetch attempt threw", { attempt: i + 1, error: lastError.message });
    }
    if (i < maxRetries - 1) {
      const delay = Math.pow(2, i) * 1000 + Math.random() * 1000;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError || new Error(`Fetch failed after ${maxRetries} attempts`);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return corsPreflight(req);

  const requestId = req.headers.get("X-Request-Id") || crypto.randomUUID();

  const logger = createLogger(requestId);
  logger.info("asset-ocr started");

  try {
    // Auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      logger.warn("Unauthorized: missing bearer token");
      return jsonResponse({ error: "Não autorizado", requestId }, 401, req);
    }

    // Parse + validate
    const raw = await req.json().catch(() => null);
    const parsed = BodySchema.safeParse(raw);
    if (!parsed.success) {
      logger.warn("Invalid parameters:", { detail: parsed.error.flatten() });
      return jsonResponse(
        { error: "Parâmetros inválidos", details: parsed.error.flatten(), requestId },
        400,
        req,
      );
    }
    const { assetId, filePath, mimeType } = parsed.data;

    const startTimestamp = Date.now();
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const aiApiKey = getAiTextApiKey();
    if (!aiApiKey) {
      logger.error("DEEPSEEK_API_KEY is missing");
      return jsonResponse(aiNotConfiguredPayload({ requestId }), AI_NOT_CONFIGURED_STATUS, req);
    }

    // User-scoped client validates JWT and respects RLS
    const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      logger.warn("Invalid session:", { detail: userErr });
      return jsonResponse({ error: "Sessão inválida", requestId }, 401, req);
    }

    // Service-role client to update OCR fields after RLS check
    const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE);

    // RLS check: user must be able to read the asset
    const { data: asset, error: assetErr } = await userClient
      .from("assets")
      .select("id, file_path, mime_type, organization_id")
      .eq("id", assetId)
      .maybeSingle();
    if (assetErr || !asset) {
      logger.warn("Asset not found or permission denied", { assetId, error: assetErr });
      return jsonResponse({ error: "Asset não encontrado ou sem permissão", requestId }, 404, req);
    }

    if (!mimeType.startsWith("image/")) {
      logger.info("Skipping non-image mime type", { mimeType });
      await adminClient
        .from("assets")
        .update({ ocr_status: "skipped", ocr_text: null })
        .eq("id", assetId);
      return jsonResponse({ ok: true, skipped: true }, 200, req);
    }

    // Rate limit por usuário (feature: asset-ocr)
    const { data: rl } = await adminClient.rpc("check_and_consume_ai_rate_limit", {
      _user_id: userData.user.id,
      _feature: "asset-ocr",
      _limit_per_min: 10,
    });
    if (rl && (rl as { allowed?: boolean }).allowed === false) {
      return jsonResponse(
        { error: "Muitas requisições. Aguarde alguns segundos.", requestId },
        429,
        req,
      );
    }

    // Mark pending
    await adminClient.from("assets").update({ ocr_status: "pending" }).eq("id", assetId);

    // Signed URL → fetch image → base64
    const { data: signed, error: signErr } = await adminClient.storage
      .from("assets")
      .createSignedUrl(filePath, 60 * 60);

    if (signErr || !signed) {
      logger.error("Failed to generate signed URL:", { detail: signErr });
      await adminClient.from("assets").update({ ocr_status: "failed" }).eq("id", assetId);
      return jsonResponse({ error: "Falha ao gerar URL assinada", requestId }, 500, req);
    }

    const imgRes = await fetchWithRetry(signed.signedUrl);
    if (!imgRes.ok) {
      logger.error("Failed to download image from signed URL", { status: imgRes.status });
      await adminClient.from("assets").update({ ocr_status: "failed" }).eq("id", assetId);
      return jsonResponse({ error: "Falha ao baixar imagem", requestId }, 500, req);
    }
    const imgBuffer = new Uint8Array(await imgRes.arrayBuffer());
    // Base64 encode
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < imgBuffer.length; i += chunkSize) {
      binary += String.fromCharCode(...imgBuffer.subarray(i, i + chunkSize));
    }
    const base64 = btoa(binary);
    const dataUrl = `data:${mimeType};base64,${base64}`;

    // DeepSeek com structured tool
    const aiRes = await fetchWithRetry(AI_TEXT_COMPLETIONS_URL, {
      method: "POST",
      headers: aiHeaders(aiApiKey),
      body: JSON.stringify({
        ...AI_TEXT_DEFAULTS,
        model: AI_MODELS.visionPlus,
        messages: [
          {
            role: "system",
            content:
              "Você é um extrator de texto OCR. Sua única tarefa é chamar a função extract_text com todo o texto visível na imagem. Preserve quebras de linha. Não faça comentários.",
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Extraia todo o texto visível nesta imagem." },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "extract_text",
              description: "Retorna o texto extraído da imagem.",
              parameters: {
                type: "object",
                properties: {
                  text: {
                    type: "string",
                    description: "Texto extraído. Vazio se não houver texto.",
                  },
                  has_text: { type: "boolean" },
                },
                required: ["text", "has_text"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "extract_text" } },
      }),
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text().catch(() => "");
      logger.error("AI gateway error:", { detail: aiRes.status, errText });
      await adminClient.from("assets").update({ ocr_status: "failed" }).eq("id", assetId);
      if (aiRes.status === 429) {
        return jsonResponse(
          { error: "Muitas requisições. Tente novamente em instantes.", requestId },
          429,
          req,
        );
      }
      if (aiRes.status === 402) {
        return jsonResponse(
          {
            error:
              "Créditos do AI Gateway esgotados. Adicione créditos em Settings > Workspace > Usage.",
            requestId,
          },
          402,
          req,
        );
      }
      return jsonResponse({ error: "Falha no AI Gateway", requestId }, 502, req);
    }

    const aiJson = await aiRes.json();
    const usage = aiJson?.usage || {};
    const toolCall = aiJson?.choices?.[0]?.message?.tool_calls?.[0];

    // Log usage
    await adminClient.from("ai_usage_log").insert({
      organization_id: asset.organization_id,
      user_id: userData.user.id,
      feature_name: "asset-ocr",
      model_name: AI_MODELS.visionPlus,
      tokens_in: usage.prompt_tokens || 0,
      tokens_out: usage.completion_tokens || 0,
      cost_estimate:
        (usage.prompt_tokens || 0) * 0.00000015 + (usage.completion_tokens || 0) * 0.0000006, // Approximate
      metadata: { assetId },
    });

    let extractedText = "";
    let hasText = false;
    if (toolCall?.function?.arguments) {
      try {
        const args = JSON.parse(toolCall.function.arguments);
        extractedText = typeof args.text === "string" ? args.text : "";
        hasText = Boolean(args.has_text) && extractedText.trim().length > 0;
      } catch (e) {
        logger.error("Falha ao parsear tool_call args", { error: e });
      }
    }

    // Truncate to 5000 chars
    const finalText = hasText ? extractedText.slice(0, 5000) : null;

    const { error: updErr } = await adminClient
      .from("assets")
      .update({ ocr_text: finalText, ocr_status: "done" })
      .eq("id", assetId);
    if (updErr) {
      logger.error("Failed to save OCR:", { detail: updErr });
      await adminClient.from("assets").update({ ocr_status: "failed" }).eq("id", assetId);
      return jsonResponse({ error: "Falha ao salvar texto extraído", requestId }, 500, req);
    }

    const executionTimeMs = Date.now() - startTimestamp;
    logger.info("asset-ocr completed", {
      textLength: finalText?.length ?? 0,
      durationMs: executionTimeMs,
    });
    return jsonResponse(
      { ok: true, length: finalText?.length ?? 0, hasText, requestId, executionTimeMs },
      200,
      req,
    );
  } catch (e) {
    logger.error("asset-ocr fatal error:", { detail: e });
    return jsonResponse({ error: "Erro interno", requestId }, 500, req);
  }
});
