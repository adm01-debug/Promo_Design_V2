import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";

/**
 * Verificação em duas etapas que trancava o usuário (achado crítico da
 * auditoria de 26/12/2026). Antes: o nível do segundo fator era lido de
 * `user.app_metadata.aal` (campo que o Supabase nunca grava), `isMfaStrong`
 * ficava sempre false, ProtectedRoute mandava para /auth e o Auth devolvia
 * para / — loop infinito, sem nenhuma saída.
 */

const estado = {
  currentLevel: "aal1" as "aal1" | "aal2",
  userId: null as string | null,
  hasVerifiedFactor: true,
  signOut: vi.fn(),
};

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: () => {} } },
      }),
      mfa: {
        getAuthenticatorAssuranceLevel: async () => ({
          data: {
            currentLevel: estado.currentLevel,
            nextLevel: estado.hasVerifiedFactor ? "aal2" : "aal1",
            currentAuthenticationMethods: [],
          },
          error: null,
        }),
        listFactors: async () => ({
          data: {
            all: [],
            totp: estado.hasVerifiedFactor
              ? [{ id: "factor-1", status: "verified", factor_type: "totp" }]
              : [],
          },
          error: null,
        }),
        challenge: async () => ({ data: { id: "challenge-1" }, error: null }),
        verify: async () => ({ data: {}, error: null }),
      },
      signOut: async () => {
        estado.signOut();
        estado.userId = null;
        return { error: null };
      },
    },
  },
}));

vi.mock("@/hooks/use-auth", async (importOriginal) => {
  const { useAuthContext } = await importOriginal<typeof import("@/contexts/AuthContext")>();
  return { useAuth: useAuthContext };
});

vi.mock("@/lib/error-logger", () => ({
  ErrorLogger: { error: vi.fn(), warn: vi.fn() },
}));

vi.mock("sonner", () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() } }));

// A tela de login real carrega painel ilustrativo e formulário completo; aqui o
// que importa é o tratamento de MFA, então a página Auth é montada de verdade
// mas o painel lateral é neutralizado.
vi.mock("@/components/AuthLeftPanel", () => ({ default: () => null }));

import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import MfaChallenge from "@/components/MfaChallenge";
import Auth from "@/pages/Auth";

/**
 * Deixa o contexto enxergar uma sessão autenticada. O mock do client devolve
 * `session: null`; aqui a sessão é injetada substituindo `getSession` no import
 * do módulo mockado não é possível, então montamos o provider com a sessão
 * vinda do evento de auth do supabase — para isso o mock abaixo expõe um
 * gatilho de sessão.
 */
function renderComSessao(ui: ReactNode) {
  return render(
    <MemoryRouter initialEntries={["/painel"]}>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  estado.currentLevel = "aal1";
  estado.hasVerifiedFactor = true;
  estado.signOut = vi.fn();
});

describe("segundo fator — sempre existe saída", () => {
  it("quem perdeu o autenticador consegue encerrar a sessão pendente", async () => {
    const onCancel = vi.fn();
    render(<MfaChallenge onSuccess={() => {}} onCancel={onCancel} />);

    fireEvent.click(screen.getByRole("button", { name: /sair e entrar com outra conta/i }));

    await waitFor(() => expect(estado.signOut).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onCancel).toHaveBeenCalled());
  });

  it("oferece saída mesmo quando a tela é aberta sem callback de cancelamento", () => {
    render(<MfaChallenge onSuccess={() => {}} />);
    expect(screen.getByRole("button", { name: /sair e entrar com outra conta/i })).toBeTruthy();
  });
});
