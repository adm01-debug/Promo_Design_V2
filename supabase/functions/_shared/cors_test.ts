import { assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { corsPreflight, getCorsHeaders } from "./cors.ts";

function reqWithOrigin(origin: string) {
  return new Request("http://localhost/", { method: "OPTIONS", headers: { Origin: origin } });
}

Deno.test("cors: libera o dominio de producao na Vercel", () => {
  const headers = getCorsHeaders(reqWithOrigin("https://promo-design-v2.vercel.app"));
  assertEquals(headers["Access-Control-Allow-Origin"], "https://promo-design-v2.vercel.app");
});

Deno.test("cors: permite o header x-request-id no preflight", () => {
  const allowed = getCorsHeaders(reqWithOrigin("https://promo-design-v2.vercel.app"))[
    "Access-Control-Allow-Headers"
  ].toLowerCase();
  assertEquals(allowed.includes("x-request-id"), true);
});

Deno.test("cors: aceita localhost de desenvolvimento", () => {
  const headers = getCorsHeaders(reqWithOrigin("http://localhost:5173"));
  assertEquals(headers["Access-Control-Allow-Origin"], "http://localhost:5173");
});

Deno.test("cors: nao ecoa origem desconhecida", () => {
  const headers = getCorsHeaders(reqWithOrigin("https://evil.example"));
  assertEquals(headers["Access-Control-Allow-Origin"] !== "https://evil.example", true);
});

Deno.test("cors: preflight responde 200 com o header do pedido", () => {
  const res = corsPreflight(reqWithOrigin("https://promo-design-v2.vercel.app"));
  assertEquals(res.status, 200);
  assertEquals(
    res.headers.get("Access-Control-Allow-Origin"),
    "https://promo-design-v2.vercel.app",
  );
});

// O preflight precisa liberar `x-contract-version`: as entradas que negociam
// versao de contrato (external-db-bridge e as demais) sao chamadas do navegador
// e o header seria recusado antes de chegar na function.
Deno.test("cors: permite o header x-contract-version no preflight", () => {
  const req = new Request("https://edge.test/fn", {
    method: "OPTIONS",
    headers: { Origin: "https://promo-design-v2.vercel.app" },
  });
  const headers = getCorsHeaders(req);
  assertEquals(headers["Access-Control-Allow-Headers"].includes("x-contract-version"), true);
});
