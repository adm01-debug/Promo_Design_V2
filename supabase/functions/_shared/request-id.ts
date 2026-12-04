// Correlation-id compartilhado pelas edge functions que nao tinham requestId
// (ADR-0007). O valor chega pelo header `x-request-id` quando existe ou vira um
// UUID novo por invocacao; sempre volta no header da resposta para o chamador.
import { getCorsHeaders } from "./cors.ts";

export function requestIdFrom(req: Request): string {
  return req.headers.get("x-request-id")?.trim() || crypto.randomUUID();
}

/** `console.log`/`error` prefixados com `[requestId]`, no padrao das demais functions. */
export function logWith(requestId: string) {
  return {
    info: (...args: unknown[]) => console.log(`[${requestId}]`, ...args),
    error: (...args: unknown[]) => console.error(`[${requestId}]`, ...args),
  };
}

/** Response JSON com CORS + `x-request-id`. */
export function jsonWith(req: Request, requestId: string) {
  return (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: {
        ...getCorsHeaders(req),
        "Content-Type": "application/json",
        "x-request-id": requestId,
      },
    });
}

/**
 * Headers de resposta com `Content-Type` e `x-request-id`, para as functions
 * que ja geram o proprio `requestId` e so precisam devolve-lo ao chamador.
 */
export function jsonHeadersWithRequestId(req: Request, requestId: string): Record<string, string> {
  return {
    ...getCorsHeaders(req),
    "Content-Type": "application/json",
    "x-request-id": requestId,
  };
}

/** Le o `x-request-id` do request (aceita o header legado `X-Request-Id`) ou gera um UUID. */
export function resolveRequestId(req: Request): string {
  return req.headers.get("x-request-id")?.trim() || crypto.randomUUID();
}
