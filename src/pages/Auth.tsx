import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion, AnimatePresence } from "framer-motion";
import { Layers, Mail, Lock, Eye, EyeOff, Shield } from "lucide-react";
import { toast } from "sonner";
import { mensagemErro } from "@/lib/mensagem-erro";
import { useAuth } from "@/hooks/use-auth";
import { Navigate, useNavigate } from "react-router-dom";
import AuthLeftPanel from "@/components/AuthLeftPanel";
import MfaChallenge from "@/components/MfaChallenge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  isRememberDeviceEnabled,
  setRememberDevice,
} from "@/integrations/supabase/session-storage";
import LoadingScreen from "@/components/LoadingScreen";
import { Spinner } from "@/components/ui/spinner";
import { usePageTitle } from "@/hooks/use-page-title";

type AuthMode = "login" | "forgot";

const Auth = () => {
  usePageTitle("Entrar");
  const navigate = useNavigate();
  const { user, loading: authLoading, isMfaStrong, aalResolved } = useAuth();
  const [mode, setMode] = useState<AuthMode | "mfa">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRemember] = useState(isRememberDeviceEnabled);
  const toggleRemember = (checked: boolean) => {
    setRemember(checked);
    setRememberDevice(checked);
  };
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [sentTo, setSentTo] = useState("");

  const emailError = useMemo(() => {
    if (!touched.email || !email) return "";
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "E-mail inválido";
  }, [email, touched.email]);
  const passwordError = useMemo(() => {
    if (!touched.password || !password || mode === "forgot") return "";
    return password.length < 10 ? "Mínimo de 10 caracteres" : "";
  }, [password, touched.password, mode]);

  const hasVerifiedFactor = !!user?.factors?.some((f) => f.status === "verified");

  if (authLoading) return <LoadingScreen fullScreen />;
  // Enquanto o nível do segundo fator não foi lido do JWT, não sabemos se a
  // sessão está completa (AAL2) ou pendente (AAL1) — redirecionar aqui é o que
  // devolvia o usuário ao painel sem nunca mostrar o desafio do autenticador.
  if (user && hasVerifiedFactor && !aalResolved) return <LoadingScreen fullScreen />;
  if (user && !(hasVerifiedFactor && !isMfaStrong)) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSentTo(email);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;

        const factors = await supabase.auth.mfa.listFactors();
        if (factors.data?.totp.some((f) => f.status === "verified")) {
          setMode("mfa");
        }
      }
    } catch (error: unknown) {
      setFormError(mensagemErroLogin(error, mode));
    } finally {
      setLoading(false);
    }
  };

  // Aqui `user` só existe com fator verificado e sessão AAL1: pede o código mesmo
  // sem passar pelo formulário (página recarregada, link direto, login social).
  const tela = user ? "mfa" : mode;

  const headingText: Record<string, string> = {
    login: "Bem-vindo de volta",
    forgot: "Recupere sua senha",
    mfa: "Verificação",
  };
  const subtitleText: Record<string, string> = {
    login: "Entre com suas credenciais para continuar",
    forgot: "Enviaremos um link para redefinir sua senha",
    mfa: "Confirme sua identidade",
  };

  return (
    <main className="min-h-screen bg-background flex">
      <a
        href="#auth-form"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-tour focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        Pular para o formulário
      </a>
      <AuthLeftPanel />

      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md space-y"
        >
          <div className="flex lg:hidden items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center shadow-glow">
              <Layers className="w-6 h-6 text-primary-foreground" aria-hidden="true" />
            </div>
            <span className="text-xl font-display font-semibold text-foreground">Promo Design</span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-semibold text-foreground">
              {headingText[tela]}
            </h1>
            <p className="text-sm text-foreground mt-1" id="auth-description">
              {subtitleText[tela]}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {tela === "mfa" ? (
              <motion.div
                key="mfa-challenge"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <MfaChallenge onSuccess={() => navigate("/")} onCancel={() => setMode("login")} />
              </motion.div>
            ) : (
              <motion.div
                key="auth-form-container"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <form
                  id="auth-form"
                  onSubmit={handleSubmit}
                  className="space-y-4"
                  aria-describedby="auth-description"
                  aria-label={headingText[mode]}
                  hidden={!!sentTo}
                >
                  <div className="space-y-2">
                    <Label htmlFor="email">E-mail</Label>
                    <div className="relative">
                      <Mail
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <Input
                        id="email"
                        type="email"
                        placeholder="seu@email.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setFormError("");
                        }}
                        onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                        className={`pl-10 h-11 bg-surface-1 border-border focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${emailError ? "border-destructive" : ""}`}
                        required
                        autoComplete="email"
                        aria-required="true"
                        aria-invalid={!!emailError}
                        aria-describedby={emailError ? "email-error" : undefined}
                      />
                    </div>
                    {emailError && (
                      <p id="email-error" className="text-xs text-destructive mt-1">
                        {emailError}
                      </p>
                    )}
                  </div>
                  <AnimatePresence mode="wait">
                    {mode !== "forgot" && (
                      <motion.div
                        key="password"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <Label htmlFor="password">Senha</Label>
                          {mode === "login" && (
                            <Button
                              type="button"
                              variant="link"
                              onClick={() => setMode("forgot")}
                              className="h-auto p-0 text-sm min-h-6 py-1 -my-1"
                            >
                              Esqueceu a senha?
                            </Button>
                          )}
                        </div>
                        <div className="relative">
                          <Lock
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              setFormError("");
                            }}
                            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                            className={`pl-10 pr-12 h-11 bg-surface-1 border-border focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${passwordError ? "border-destructive" : ""}`}
                            required
                            minLength={10}
                            autoComplete="current-password"
                            aria-required="true"
                            aria-invalid={!!passwordError}
                            aria-describedby={passwordError ? "password-error" : undefined}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                            className="absolute inset-y-0 right-0 my-auto flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                            ) : (
                              <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                            )}
                          </Button>
                        </div>
                        {passwordError && (
                          <p id="password-error" className="text-xs text-destructive mt-1">
                            {passwordError}
                          </p>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {mode === "login" && (
                    <div className="flex items-start gap-2 pt-1">
                      <Checkbox
                        id="remember-device"
                        checked={rememberDevice}
                        onCheckedChange={(v) => toggleRemember(v === true)}
                        className="mt-0.5"
                      />
                      <div className="flex-1">
                        <Label
                          htmlFor="remember-device"
                          className="text-sm font-normal leading-tight cursor-pointer py-2"
                        >
                          Lembrar neste dispositivo
                        </Label>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Sem esta opção a sessão é encerrada ao fechar o navegador.
                        </p>
                      </div>
                    </div>
                  )}
                  {formError && (
                    <p role="alert" className="text-body text-destructive">
                      {formError}
                    </p>
                  )}
                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 text-base font-semibold bg-gradient-primary text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    aria-busy={loading}
                  >
                    {loading ? (
                      <Spinner size="md" />
                    ) : (
                      <>
                        {mode === "login" && "Entrar"}
                        {mode === "forgot" && "Enviar link"}
                      </>
                    )}
                  </Button>
                </form>

                {sentTo && (
                  <div className="space-y-4">
                    <p role="status" className="text-body">
                      Enviamos um link para {sentTo}. Confira também a caixa de spam.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full h-11"
                      onClick={() => {
                        setSentTo("");
                        setMode("login");
                        setPassword("");
                      }}
                    >
                      Voltar ao login
                    </Button>
                  </div>
                )}

                {mode !== "forgot" && (
                  <>
                    <div className="relative mt-4" role="separator">
                      <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-border" />
                      </div>
                      <div className="relative flex justify-center text-xs">
                        <span className="bg-background px-3 text-muted-foreground uppercase tracking-wider">
                          ou
                        </span>
                      </div>
                    </div>
                    <div className="space-y-3 mt-4" role="group" aria-label="Login social">
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-11 border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        aria-label="Entrar com Google"
                        onClick={async () => {
                          const { error } = await lovable.auth.signInWithOAuth("google", {
                            redirect_uri: window.location.origin,
                          });
                          if (error) toast.error("Erro", { description: String(error) });
                        }}
                      >
                        <svg className="w-5 h-5 " viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                            fill="#4285F4"
                          />
                          <path
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            fill="#34A853"
                          />
                          <path
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                            fill="#FBBC05"
                          />
                          <path
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                            fill="#EA4335"
                          />
                        </svg>
                        Entrar com Google
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-11 border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        aria-label="Entrar com Apple"
                        onClick={async () => {
                          const { error } = await lovable.auth.signInWithOAuth("apple", {
                            redirect_uri: window.location.origin,
                          });
                          if (error) toast.error("Erro", { description: String(error) });
                        }}
                      >
                        <svg
                          className="w-5 h-5 "
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                        </svg>
                        Entrar com Apple
                      </Button>
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="text-center text-xs text-muted-foreground mt-6">
            {mode === "login" && (
              <p className="italic">
                Sistema de uso exclusivo da Promo Brindes. Novos acessos somente via administrador.
              </p>
            )}
            {mode === "forgot" && (
              <Button
                type="button"
                variant="link"
                onClick={() => setMode("login")}
                className="h-auto p-0 text-xs font-medium"
              >
                Voltar ao login
              </Button>
            )}
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground pt-2 mt-4">
            <Shield className="w-4.5 h-4.5" aria-hidden="true" />
            <span>Conexão segura · Dados criptografados</span>
          </div>
        </motion.div>
      </div>
    </main>
  );
};

export default Auth;

const MENSAGEM_ENTRADA: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Confirme seu e-mail antes de entrar.",
  over_request_rate_limit: "Muitas tentativas. Aguarde um minuto.",
};

function mensagemErroLogin(error: unknown, modo: AuthMode | "mfa"): string {
  const padrao =
    modo === "forgot"
      ? "Não foi possível enviar o link. Tente novamente."
      : "Não foi possível entrar. Tente novamente.";
  const codigo = (error as { code?: string } | null)?.code;
  if (codigo && MENSAGEM_ENTRADA[codigo]) return MENSAGEM_ENTRADA[codigo];
  if (error instanceof Error && /failed to fetch|networkerror/i.test(error.message)) {
    return mensagemErro(error, "entrar");
  }
  return padrao;
}
