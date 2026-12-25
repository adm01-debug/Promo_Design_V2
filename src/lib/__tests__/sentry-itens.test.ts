import { afterEach, describe, expect, it } from "vitest";
import * as Sentry from "@sentry/react";

import { opcoesDePrivacidade } from "@/lib/sentryPrivacidade";

/** Liga o SDK real com as opções do app e guarda o que iria para a rede. */
function ligar() {
  const enviados: string[] = [];
  Sentry.init({
    dsn: "https://public@o0.ingest.sentry.io/1",
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 1.0,
    ...opcoesDePrivacidade(),
    transport: () => ({
      send: async (envelope) => {
        enviados.push(JSON.stringify(envelope));
        return {};
      },
      flush: async () => true,
    }),
  });
  return {
    async tudo() {
      Sentry.getActiveSpan()?.end();
      await Sentry.flush(2000);
      return enviados.join("\n");
    },
    enviados,
  };
}

const LINKS = [
  "https://app.exemplo/mockup/approve/CODIGOSECRETO1",
  "https://app.exemplo/Brand/Public/CODIGOSECRETO2",
];

describe("Sentry: o que sai pela rede", () => {
  afterEach(async () => {
    await Sentry.close();
    Sentry.getCurrentScope().clear();
    Sentry.getIsolationScope().clear();
    document.body.innerHTML = "";
  });

  it("código de link, Referer e query não saem", async () => {
    window.history.pushState({}, "", "/mockup/approve/CODIGOSECRETO0");
    Object.defineProperty(document, "referrer", { value: LINKS[0], configurable: true });
    const sdk = ligar();
    Sentry.addBreadcrumb({ category: "navigation", data: { from: LINKS[0], to: LINKS[1] } });
    Sentry.startSpan({ name: `GET ${LINKS[0]}`, attributes: { "url.full": LINKS[1] } }, () => {});
    Sentry.captureException(new Error(`falhou em ${LINKS[0]} e ${LINKS[1]}`));
    const tudo = await sdk.tudo();
    expect(tudo).toContain("falhou em");
    expect(tudo).toContain('"type":"span"');
    expect(tudo).not.toContain("CODIGOSECRETO");
    expect(tudo.toLowerCase()).not.toContain("referer");
  });

  it("rótulo de elemento não sai no clique nem no span; usuário só com id", async () => {
    const sdk = ligar();
    Sentry.setUser({ id: "u1", email: "ana@x.com", username: "Fulana", name: "Fulana" });
    document.body.innerHTML =
      '<button aria-label="Fulana &quot;da&quot; Silva" title="Fulana" name="Fulana"><img alt="Fulana"></button>';
    document.querySelector("img")!.click();
    const rotulo = 'button[aria-label="Fulana "da" Silva"] > img[alt="Fulana"]';
    Sentry.startSpan({ name: rotulo, attributes: { "lcp.element": rotulo } }, () => {});
    await new Promise((r) => setTimeout(r, 1100));
    Sentry.captureException(new Error("depois do clique"));
    const tudo = await sdk.tudo();
    expect(tudo).toContain('"category":"ui.click"');
    expect(tudo).toContain('"type":"span"');
    expect(tudo).toContain("user.id");
    expect(tudo).not.toContain("Fulana");
    expect(tudo).not.toMatch(/user\.(email|name|username|ip_address)/);
  });

  it("objeto lançado, linha do banco, arquivo e campos de segredo", async () => {
    const sdk = ligar();
    Sentry.captureException(
      { code: "23514", message: "violou", details: "Fulana", hint: "Fulana" },
      {
        extra: {
          linha: "Failing row contains (1, Fulana,\nrua x).",
          arquivo: "https://p.supabase.co/storage/v1/object/public/docs/Fulana.pdf",
          senha: "segredoA",
          password: 987654,
        },
        contexts: { sessao: { token: "segredoB" } },
      },
    );
    const tudo = await sdk.tudo();
    expect(tudo).toContain('"__serialized__":{"code":"23514","message":"violou"}');
    for (const proibido of ["Fulana", "segredoA", "segredoB", "987654"]) {
      expect(tudo).not.toContain(proibido);
    }
  });

  it("o teto por aba vale para captureMessage", async () => {
    const repetido = ligar();
    for (let i = 0; i < 20; i += 1) Sentry.captureMessage(i % 2 ? "aviso A" : "aviso B");
    await Sentry.flush(2000);
    expect(repetido.enviados.filter((e) => e.includes('"type":"event"'))).toHaveLength(4);
    for (let i = 0; i < 100; i += 1) Sentry.captureMessage(`aviso diferente ${i}`);
    await Sentry.flush(2000);
    expect(repetido.enviados.filter((e) => e.includes('"type":"event"'))).toHaveLength(20);
  });
});
