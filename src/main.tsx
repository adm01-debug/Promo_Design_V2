import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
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
    tracesSampleRate: 1.0,
    environment: import.meta.env.MODE,
    // Sentry é serviço externo: sem gravação de tela e sem dado de pessoa.
    ...opcoesDePrivacidade(),
  });
}

installGlobalErrorHandlers();

// Suporte offline (PND-09). No-op em dev e em navegadores sem suporte.
bootstrapServiceWorker();

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Elemento #root ausente no index.html");

createRoot(rootEl).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
