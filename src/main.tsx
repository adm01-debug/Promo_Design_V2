import React, { Component, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import ErrorState from "./components/ErrorState";
import { ErrorLogger } from "./lib/error-logger";
import "./index.css";
import * as Sentry from "@sentry/react";
import { installGlobalErrorHandlers } from "./lib/global-error-handlers";
import { opcoesDePrivacidade } from "./lib/sentryPrivacidade";
import { bootstrapServiceWorker } from "./lib/service-worker";

const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN;

if (SENTRY_DSN) {
  Sentry.init({
    dsn: SENTRY_DSN,
    integrations: [Sentry.browserTracingIntegration()],
    // Performance Monitoring
    tracesSampleRate: 0.1,
    environment: import.meta.env.MODE,
    // Sentry é serviço externo: sem gravação de tela e sem dado de pessoa.
    ...opcoesDePrivacidade(),
  });
}

installGlobalErrorHandlers();

// Suporte offline (PND-09). No-op em dev e em navegadores sem suporte.
bootstrapServiceWorker();

/**
 * Ultima rede de seguranca: o RouteErrorBoundary cobre cada rota, mas se a
 * falha acontecer antes dele (provedor de tema, contexto de sessao, import de
 * um chunk) a tela ficava em branco sem nenhuma saida para quem usava.
 */
class RootErrorBoundary extends Component<{ children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false };

  static getDerivedStateFromError() {
    return { falhou: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    ErrorLogger.fatal("Falha acima das rotas", error, {
      componentStack: info.componentStack ?? undefined,
    });
  }

  render() {
    if (this.state.falhou) {
      return (
        <ErrorState
          size="page"
          title="O aplicativo não abriu"
          description="Um erro inesperado interrompeu a carga. Recarregue a página; se continuar, avise o suporte."
          onRetry={() => window.location.reload()}
          retrySize="lg"
        />
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Elemento #root ausente no index.html");

createRoot(rootEl).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>,
);
