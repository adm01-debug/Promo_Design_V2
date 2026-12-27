import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/**
 * A main do Design ficou vermelha a partir de 680c6e84c: o AuthProvider passou
 * a esperar o nível do segundo fator lido via getAuthenticatorAssuranceLevel()
 * e, quando o token não é um JWT de verdade, o SDK lança AuthInvalidJwtError.
 * O reject não era tratado, `aalResolved` ficava false para sempre e o
 * ProtectedRoute mostrava "Carregando…" sem nunca liberar a tela.
 */

const estado = {
  lanca: true,
};

const sessao = {
  access_token: "mock-access-token",
  refresh_token: "mock-refresh-token",
  token_type: "bearer",
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: {
    id: "00000000-0000-4000-8000-000000000001",
    aud: "authenticated",
    role: "authenticated",
    email: "exemplo@exemplo.test",
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
    identities: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
};

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: sessao }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      mfa: {
        getAuthenticatorAssuranceLevel: async () => {
          if (estado.lanca) throw new Error("AuthInvalidJwtError: Invalid JWT structure");
          return {
            data: { currentLevel: "aal1", nextLevel: "aal2", currentAuthenticationMethods: [] },
            error: null,
          };
        },
      },
      signOut: async () => ({ error: null }),
    },
  },
}));

vi.mock("@/lib/error-logger", () => ({
  ErrorLogger: { error: vi.fn(), warn: vi.fn() },
}));

// A rota de login real arrasta o painel ilustrativo e o formulário completo; o
// ProtectedRoute só manda para lá, então a rota é neutralizada.
vi.mock("@/pages/Auth", () => ({ default: () => <p>tela de login</p> }));

import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";

afterEach(() => cleanup());

beforeEach(() => {
  estado.lanca = true;
});

function montar() {
  render(
    <MemoryRouter initialEntries={["/docs"]}>
      <AuthProvider>
        <ProtectedRoute>
          <p>conteúdo liberado</p>
        </ProtectedRoute>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("nível do segundo fator", () => {
  it("não fica em Carregando quando o SDK não consegue ler o nível da sessão", async () => {
    montar();
    // Antes do tratamento do reject o ProtectedRoute esperava `aalResolved`
    // para sempre e o usuário ficava preso em "Carregando…".
    expect(await screen.findByText("conteúdo liberado")).toBeTruthy();
  });

  it("libera a tela também quando o nível é lido normalmente", async () => {
    estado.lanca = false;
    montar();
    expect(await screen.findByText("conteúdo liberado")).toBeTruthy();
  });
});
