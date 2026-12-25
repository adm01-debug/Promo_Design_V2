import { describe, it, expect, afterEach } from "vitest";
import * as Sentry from "@sentry/react";
import { opcoesDePrivacidade } from "@/lib/sentryPrivacidade";

// Guarda de compatibilidade do SDK de observabilidade: os simbolos que
// `src/main.tsx` e `src/lib/error-logger.ts` usam precisam existir e se
// comportar como esperado na versao instalada.
describe("@sentry/react contrato de runtime", () => {
  afterEach(() => {
    Sentry.close();
  });

  it("expõe as integrações usadas no Sentry.init do app", () => {
    expect(typeof Sentry.browserTracingIntegration).toBe("function");
    const integrations = [Sentry.browserTracingIntegration()];
    expect(integrations).toHaveLength(1);
    for (const integration of integrations) {
      expect(integration).toBeTruthy();
      expect(typeof integration.name).toBe("string");
      expect(integration.name.length).toBeGreaterThan(0);
    }
  });

  it("inicializa com as opções do app e aceita captura de exceção", () => {
    Sentry.init({
      dsn: "https://public@o0.ingest.sentry.io/1",
      integrations: [Sentry.browserTracingIntegration()],
      tracesSampleRate: 0.1,
      environment: "test",
      ...opcoesDePrivacidade(),
    });

    const client = Sentry.getClient();
    expect(client).toBeDefined();
    expect(client?.getOptions().environment).toBe("test");

    // captureException devolve um id de evento — prova que o pipeline de
    // transporte está montado e não lança com o SDK novo.
    const eventId = Sentry.captureException(new Error("contrato sentry"));
    expect(typeof eventId).toBe("string");
    expect(eventId.length).toBeGreaterThan(0);
  });

  it("captureMessage e setTag seguem disponíveis para o error-logger", () => {
    Sentry.init({ dsn: "https://public@o0.ingest.sentry.io/1", environment: "test" });
    expect(typeof Sentry.captureException).toBe("function");
    expect(() => Sentry.setTag("teste", "sentry-v11")).not.toThrow();
    expect(() => Sentry.captureException(new Error("x"))).not.toThrow();
  });

  it("o que chega ao transporte não leva dado de pessoa nem gravação de tela", async () => {
    const enviados: string[] = [];
    window.history.pushState({}, "", "/mockup/approve/tokendolink123?q=maria");
    Sentry.init({
      dsn: "https://public@o0.ingest.sentry.io/1",
      integrations: [Sentry.browserTracingIntegration()],
      tracesSampleRate: 1.0,
      environment: "test",
      ...opcoesDePrivacidade(),
      transport: () => ({
        send: async (envelope) => {
          enviados.push(JSON.stringify(envelope));
          return {};
        },
        flush: async () => true,
      }),
    });
    Sentry.setUser({ id: "u1", email: "ana@cliente.com.br" });
    console.log("cadastro de Maria Silva");
    await fetch("data:text/plain,ok?nome=maria").catch(() => undefined);
    Sentry.startSpan({ name: "GET /rest/v1/t?nome=maria", op: "http.client" }, () => undefined);
    Sentry.captureException(new Error("falha de ana@cliente.com.br cpf 123.456.789-09"), {
      extra: { url: window.location.href, token: "segredo-do-convite" },
    });
    Sentry.getActiveSpan()?.end();
    await Sentry.flush(2000);

    const tudo = enviados.join("\n");
    expect(tudo).toContain("falha de [email] cpf [cpf]");
    expect(tudo).toContain('"type":"span"');
    for (const proibido of [
      "ana@cliente.com.br",
      "123.456.789-09",
      "maria",
      "Maria",
      "tokendolink123",
      "segredo-do-convite",
      "replay_event",
      "user.email",
    ]) {
      expect(tudo).not.toContain(proibido);
    }
  });
});
