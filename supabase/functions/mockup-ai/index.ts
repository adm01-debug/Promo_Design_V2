import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { z } from "https://esm.sh/zod@3.23.8";
import {
  AI_CHAT_COMPLETIONS_URL,
  AI_MODELS,
  AI_NOT_CONFIGURED_STATUS,
  AI_TEXT_COMPLETIONS_URL,
  AI_TEXT_DEFAULTS,
  aiHeaders,
  aiNotConfiguredPayload,
  getAiApiKey,
  getAiTextApiKey,
} from "../_shared/ai.ts";
import { corsPreflight } from "../_shared/cors.ts";
import { jsonHeadersWithRequestId, resolveRequestId } from "../_shared/request-id.ts";
import { createLogger, logger as rootLogger } from "../_shared/logger.ts";

function jsonResponse(data: unknown, status: number, req: Request) {
  const requestId = resolveRequestId(req);
  return new Response(JSON.stringify(data), {
    status,
    headers: jsonHeadersWithRequestId(req, requestId),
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

// ─── Zod Schemas ───────────────────────────────────────────
const RemoveBgSchema = z.object({
  action: z.literal("remove-bg"),
  imageBase64: z.string().min(10).max(10_000_000),
});

const SuggestPlacementSchema = z.object({
  action: z.literal("suggest-placement"),
  productName: z.string().max(500).optional(),
  templateId: z.string().max(100).optional(),
  areaWidth: z.number().min(0.1).max(200).optional(),
  areaHeight: z.number().min(0.1).max(200).optional(),
});

const RequestSchema = z.discriminatedUnion("action", [RemoveBgSchema, SuggestPlacementSchema]);

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return corsPreflight(req);
  }

  const requestId = req.headers.get("X-Request-Id") || crypto.randomUUID();
  const logger = createLogger(requestId);
  const startTimestamp = Date.now();
  logger.info("mockup-ai started");

  try {
    // ─── Auth check ────────────────────────────────────────
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      logger.warn("Unauthorized: missing bearer token");
      return jsonResponse({ error: "Unauthorized", requestId }, 401, req);
    }

    // ─── API Key check early ───────────────────────────────
    const aiApiKey = getAiApiKey();
    const aiTextApiKey = getAiTextApiKey();
    if (!aiApiKey && !aiTextApiKey) {
      logger.error("OPENROUTER_API_KEY and DEEPSEEK_API_KEY are missing");
      return jsonResponse(aiNotConfiguredPayload({ requestId }), AI_NOT_CONFIGURED_STATUS, req);
    }

    // ─── Input Validation early ──────────────────────────
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return jsonResponse({ error: "Corpo da requisição inválido", requestId }, 400, req);
    }

    const parsed = RequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      logger.warn("Validation failed:", { detail: parsed.error.flatten().fieldErrors });
      return jsonResponse(
        { error: "Validação falhou", details: parsed.error.flatten().fieldErrors, requestId },
        400,
        req,
      );
    }
    const body = parsed.data;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData?.user) {
      logger.warn("Invalid session:", { detail: userErr });
      return jsonResponse({ error: "Unauthorized", requestId }, 401, req);
    }

    // Fetch user's organization
    const { data: orgData } = await supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", userData.user.id)
      .limit(1)
      .maybeSingle();

    const orgId = orgData?.organization_id;

    // Cliente service_role para invocar RPCs SECURITY DEFINER com privilégio mínimo
    // (as funções `check_ai_quota` e `check_and_consume_ai_rate_limit` não são mais
    // expostas ao role `authenticated` — ver ADR-0009).
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY")!,
    );

    // Check quota before call
    if (orgId) {
      const { data: hasQuota } = await admin.rpc("check_ai_quota", {
        _org_id: orgId,
        _required_cost: 0,
      });
      if (hasQuota === false) {
        logger.warn("Quota exceeded", { orgId });
        return jsonResponse(
          { error: "Quota de IA da organização atingida para este mês.", requestId },
          403,
          req,
        );
      }
    }

    // ─── Rate limit por usuário (protege contra abuso de custo AI) ──
    const featureKey = `mockup-ai:${body.action}`;
    const limitPerMin = body.action === "remove-bg" ? 10 : 30;
    const { data: rl } = await admin.rpc("check_and_consume_ai_rate_limit", {
      _user_id: userData.user.id,
      _feature: featureKey,
      _limit_per_min: limitPerMin,
    });
    if (rl && (rl as { allowed?: boolean }).allowed === false) {
      logger.warn("Rate limit hit", { userId: userData.user.id, featureKey });
      return jsonResponse(
        {
          error: "Muitas requisições em pouco tempo. Aguarde alguns segundos e tente novamente.",
          retryAfterSeconds: 60,
          requestId,
        },
        429,
        req,
      );
    }

    // ─── Action: Remove Background ─────────────────────────
    if (body.action === "remove-bg") {
      if (!aiApiKey) {
        logger.error("OPENROUTER_API_KEY is missing");
        return jsonResponse(aiNotConfiguredPayload({ requestId }), AI_NOT_CONFIGURED_STATUS, req);
      }
      const response = await fetchWithRetry(AI_CHAT_COMPLETIONS_URL, {
        method: "POST",
        headers: aiHeaders(aiApiKey),
        body: JSON.stringify({
          model: AI_MODELS.image,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: "Remove the background from this image completely. Keep only the main subject/logo with a transparent background. Output the cleaned image.",
                },
                {
                  type: "image_url",
                  image_url: { url: body.imageBase64 },
                },
              ],
            },
          ],
          modalities: ["image", "text"],
        }),
      });

      if (!response.ok) {
        const t = await response.text().catch(() => "");
        logger.error("AI gateway error (remove-bg):", { detail: response.status, t });
        if (response.status === 429) {
          return jsonResponse(
            {
              error: "Limite de requisições excedido. Tente novamente em alguns segundos.",
              requestId,
            },
            429,
            req,
          );
        }
        if (response.status === 402) {
          return jsonResponse(
            {
              error:
                "Créditos de IA esgotados no provedor. Adicione créditos na conta do OpenRouter e tente novamente.",
              requestId,
            },
            402,
            req,
          );
        }
        return jsonResponse({ error: "Erro no serviço de IA", requestId }, 500, req);
      }

      const data = await response.json();
      const usage = data.usage || {};
      const resultImage = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

      // Log usage
      if (orgId) {
        await supabase.from("ai_usage_log").insert({
          organization_id: orgId,
          user_id: userData.user.id,
          feature_name: "mockup-ai:remove-bg",
          model_name: AI_MODELS.image,
          tokens_in: usage.prompt_tokens || 0,
          tokens_out: usage.completion_tokens || 0,
          cost_estimate: 0.01,
          metadata: { action: body.action },
        });
      }

      if (!resultImage) {
        logger.warn("AI did not return a processed image");
        return jsonResponse({ error: "IA não retornou imagem processada", requestId }, 500, req);
      }

      const executionTimeMs = Date.now() - startTimestamp;
      logger.info("remove-bg completed", { executionTimeMs });
      return jsonResponse({ imageBase64: resultImage, requestId, executionTimeMs }, 200, req);
    }

    // ─── Action: Suggest Placement ──────────────────────────
    if (body.action === "suggest-placement") {
      if (!aiTextApiKey) {
        logger.error("DEEPSEEK_API_KEY is missing");
        return jsonResponse(aiNotConfiguredPayload({ requestId }), AI_NOT_CONFIGURED_STATUS, req);
      }
      const response = await fetchWithRetry(AI_TEXT_COMPLETIONS_URL, {
        method: "POST",
        headers: aiHeaders(aiTextApiKey),
        body: JSON.stringify({
          ...AI_TEXT_DEFAULTS,
          model: AI_MODELS.vision,
          messages: [
            {
              role: "system",
              content:
                "You are a mockup placement expert. Suggest optimal parameters. Always use the suggest_placement tool.",
            },
            {
              role: "user",
              content: `Product: ${body.productName || "Generic product"} | Template: ${body.templateId || "custom"} | Area: ${body.areaWidth || 15}x${body.areaHeight || 15}cm`,
            },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "suggest_placement",
                description: "Suggest optimal parameters",
                parameters: {
                  type: "object",
                  properties: {
                    scale: { type: "number" },
                    xPercent: { type: "number" },
                    yPercent: { type: "number" },
                    rotation: { type: "number" },
                    blendMode: {
                      type: "string",
                      enum: ["normal", "multiply", "screen", "overlay", "darken", "color-burn"],
                    },
                    surfaceType: {
                      type: "string",
                      enum: ["flat", "curved", "cylindrical", "spherical", "angled"],
                    },
                    opacity: { type: "number" },
                    reasoning: { type: "string" },
                  },
                  required: [
                    "scale",
                    "xPercent",
                    "yPercent",
                    "rotation",
                    "blendMode",
                    "surfaceType",
                    "opacity",
                    "reasoning",
                  ],
                },
              },
            },
          ],
          tool_choice: { type: "function", function: { name: "suggest_placement" } },
        }),
      });

      if (!response.ok) {
        const t = await response.text().catch(() => "");
        logger.error("AI gateway error (suggest-placement):", { detail: response.status, t });
        return jsonResponse({ error: "Erro no serviço de IA", requestId }, 500, req);
      }

      const data = await response.json();
      const usage = data.usage || {};
      const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];

      if (orgId) {
        await supabase.from("ai_usage_log").insert({
          organization_id: orgId,
          user_id: userData.user.id,
          feature_name: "mockup-ai:suggest-placement",
          model_name: AI_MODELS.vision,
          tokens_in: usage.prompt_tokens || 0,
          tokens_out: usage.completion_tokens || 0,
          cost_estimate: 0.001,
          metadata: { action: body.action },
        });
      }

      if (!toolCall) {
        return jsonResponse({ error: "IA não retornou sugestão", requestId }, 500, req);
      }

      const suggestion = JSON.parse(toolCall.function.arguments);
      const executionTimeMs = Date.now() - startTimestamp;
      logger.info("suggest-placement completed", { executionTimeMs });
      return jsonResponse({ ...suggestion, requestId, executionTimeMs }, 200, req);
    }

    return jsonResponse({ error: "Ação desconhecida" }, 400, req);
  } catch (e) {
    logger.error("mockup-ai fatal error:", { detail: e });
    return jsonResponse({ error: "Erro interno", requestId }, 500, req);
  }
});
