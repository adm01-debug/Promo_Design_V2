import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Quem tem segundo fator verificado precisa ver a tela de código sempre que a
 * sessão está só em AAL1: logo após a senha, ao recarregar a página ou ao abrir
 * uma rota protegida. AuthProvider, ProtectedRoute, Auth e MfaChallenge são os
 * reais; só o SDK é simulado.
 */

const CODIGO_CERTO = "123456";

const sdk = vi.hoisted(() => ({
  session: null as null | { access_token: string; user: Record<string, unknown> },
  ouvintes: new Set<(evento: string, sessao: unknown) => void>(),
  fator: "verified" as "verified" | "unverified" | null,
  falhaDeRede: false,
  verificacoes: 0,
  emitir(evento: string, nivel: "aal1" | "aal2" | null) {
    const fatores = this.fator ? [{ id: "f1", status: this.fator, factor_type: "totp" }] : [];
    this.session = nivel ? { access_token: nivel, user: { id: "u1", factors: fatores } } : null;
    this.ouvintes.forEach((ouvir) => ouvir(evento, this.session));
  },
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: sdk.session }, error: null }),
      onAuthStateChange: (ouvir: (evento: string, sessao: unknown) => void) => {
        sdk.ouvintes.add(ouvir);
        return { data: { subscription: { unsubscribe: () => sdk.ouvintes.delete(ouvir) } } };
      },
      signInWithPassword: async () => {
        sdk.emitir("SIGNED_IN", "aal1");
        return { error: null };
      },
      signOut: async () => {
        sdk.emitir("SIGNED_OUT", null);
        return { error: null };
      },
      mfa: {
        getAuthenticatorAssuranceLevel: async () => ({
          data: { currentLevel: sdk.session?.access_token ?? null },
          error: null,
        }),
        listFactors: async () => ({
          data: { totp: sdk.fator === "verified" ? [{ id: "f1", status: "verified" }] : [] },
          error: null,
        }),
        challenge: async () => {
          if (sdk.falhaDeRede) return { data: null, error: new Error("Failed to fetch") };
          return { data: { id: "c1" }, error: null };
        },
        verify: async ({ code }: { code: string }) => {
          sdk.verificacoes += 1;
          if (code !== CODIGO_CERTO) return { data: null, error: new Error("invalid_code") };
          sdk.emitir("MFA_CHALLENGE_VERIFIED", "aal2");
          return { data: {}, error: null };
        },
      },
    },
  },
}));

vi.mock("@/hooks/use-auth", async () => {
  const { useAuthContext } = await import("@/contexts/AuthContext");
  return { useAuth: useAuthContext };
});
vi.mock("@/integrations/lovable/index", () => ({ lovable: { auth: {} } }));
vi.mock("@/lib/error-logger", () => ({ ErrorLogger: { error: vi.fn(), warn: vi.fn() } }));
vi.mock("sonner", () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/AuthLeftPanel", () => ({ default: () => null }));
vi.mock("@/components/ui/input-otp", () => ({
  InputOTP: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <input aria-label="Código" value={value} onChange={(e) => onChange(e.target.value)} />
  ),
  InputOTPGroup: ({ children }: { children?: ReactNode }) => <>{children}</>,
  InputOTPSlot: () => null,
}));

import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Auth from "@/pages/Auth";

// O Checkbox do formulário de senha mede o próprio tamanho; o jsdom não tem isso.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

function abrir(rota: string) {
  render(
    <MemoryRouter initialEntries={[rota]}>
      <AuthProvider>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route
            path="*"
            element={
              <ProtectedRoute>
                <p>sistema liberado</p>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

const campoCodigo = () => screen.findByLabelText("Código");
const digitar = async (codigo: string) =>
  fireEvent.change(await campoCodigo(), { target: { value: codigo } });
const semSistema = () => expect(screen.queryByText("sistema liberado")).toBeNull();

async function entrarComSenha() {
  fireEvent.change(await screen.findByLabelText("E-mail"), {
    target: { value: "exemplo@exemplo.test" },
  });
  fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "senha-de-exemplo" } });
  fireEvent.submit(screen.getByRole("form"));
}

beforeEach(() => {
  sdk.session = null;
  sdk.ouvintes.clear();
  sdk.fator = "verified";
  sdk.falhaDeRede = false;
  sdk.verificacoes = 0;
});
afterEach(() => cleanup());

describe("entrada com segundo fator", () => {
  it("senha, tela de código, código certo e sistema", async () => {
    abrir("/auth");
    await entrarComSenha();
    expect(await campoCodigo()).toBeTruthy();
    semSistema();
    await digitar(CODIGO_CERTO);
    expect(await screen.findByText("sistema liberado")).toBeTruthy();
    expect(sdk.verificacoes).toBe(1);
  });

  it.each(["/", "/configuracoes", "/auth"])(
    "sessão pendente aberta em %s mostra a tela de código, não o formulário de senha",
    async (rota) => {
      sdk.emitir("SIGNED_IN", "aal1");
      abrir(rota);
      expect(await campoCodigo()).toBeTruthy();
      expect(screen.queryByLabelText("Senha")).toBeNull();
      semSistema();
      await digitar(CODIGO_CERTO);
      expect(await screen.findByText("sistema liberado")).toBeTruthy();
    },
  );

  it.each(["000000", "abcdef"])("código %s é recusado e permite nova tentativa", async (ruim) => {
    sdk.emitir("SIGNED_IN", "aal1");
    abrir("/");
    await digitar(ruim);
    expect((await screen.findByRole("alert")).textContent).toMatch(/código incorreto/i);
    semSistema();
    await digitar(CODIGO_CERTO);
    expect(await screen.findByText("sistema liberado")).toBeTruthy();
  });

  it.each(["", "123"])("código incompleto (%j) não é enviado", async (parcial) => {
    sdk.emitir("SIGNED_IN", "aal1");
    abrir("/");
    await digitar(parcial);
    const botao = screen.getByRole("button", { name: /verificar código/i });
    expect((botao as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(botao);
    expect(sdk.verificacoes).toBe(0);
    semSistema();
  });

  it("serviço indisponível avisa, não libera e não trava", async () => {
    sdk.emitir("SIGNED_IN", "aal1");
    sdk.falhaDeRede = true;
    abrir("/");
    await digitar(CODIGO_CERTO);
    expect((await screen.findByRole("alert")).textContent).toMatch(/não foi possível verificar/i);
    semSistema();
    sdk.falhaDeRede = false;
    fireEvent.click(screen.getByRole("button", { name: /verificar código/i }));
    expect(await screen.findByText("sistema liberado")).toBeTruthy();
  });

  it.each([/voltar ao login/i, /sair e entrar com outra conta/i])(
    "botão %s encerra a sessão pendente e mostra o formulário de senha",
    async (nome) => {
      sdk.emitir("SIGNED_IN", "aal1");
      abrir("/");
      await campoCodigo();
      fireEvent.click(screen.getByRole("button", { name: nome }));
      expect(await screen.findByLabelText("Senha")).toBeTruthy();
      expect(sdk.session).toBeNull();
      semSistema();
    },
  );

  it("código validado em outra aba libera a aba pendente", async () => {
    sdk.emitir("SIGNED_IN", "aal1");
    abrir("/");
    await campoCodigo();
    sdk.emitir("MFA_CHALLENGE_VERIFIED", "aal2");
    expect(await screen.findByText("sistema liberado")).toBeTruthy();
  });

  it.each([null, "unverified"] as const)("fator %s entra direto, sem código", async (fator) => {
    sdk.fator = fator;
    abrir("/auth");
    await entrarComSenha();
    await waitFor(() => expect(screen.getByText("sistema liberado")).toBeTruthy());
    expect(screen.queryByLabelText("Código")).toBeNull();
  });
});
