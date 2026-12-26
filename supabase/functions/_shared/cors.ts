// Shared CORS helper for edge functions.
// Uses an allow-list so admin/maintenance endpoints do not expose a wildcard origin.

const ALLOWED_ORIGINS = [
  "https://id-preview--5da5ba25-dbc3-474e-b521-f7c17b3151a4.lovable.app",
  "https://lovable.app",
  "https://promo-design-v2.vercel.app",
  "http://localhost:8081",
  "http://localhost:5173",
  "http://localhost:3000",
  "http://127.0.0.1:8081",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:3000",
];

const ALLOW_HEADERS =
  "authorization, x-client-info, apikey, content-type, x-request-id, x-contract-version, x-cron-secret, x-access-key, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version";

export function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  const isAllowed =
    ALLOWED_ORIGINS.includes(origin) ||
    origin.endsWith(".lovable.app") ||
    origin.endsWith(".lovable.dev");
  return {
    "Access-Control-Allow-Origin": isAllowed ? origin : ALLOWED_ORIGINS[0],
    Vary: "Origin",
    "Access-Control-Allow-Headers": ALLOW_HEADERS,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  };
}

export function corsPreflight(req: Request): Response {
  return new Response("ok", { headers: getCorsHeaders(req) });
}
