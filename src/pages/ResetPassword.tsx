import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { Lock, CheckCircle, Layers, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import PasswordStrength from "@/components/PasswordStrength";
import { usePageTitle } from "@/hooks/use-page-title";

const ResetPassword = () => {
  usePageTitle("Redefinir senha");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.includes("type=recovery")) {
      toast.error("Link inválido ou vencido. Peça um novo em “Esqueceu a senha?”.", {
        id: "link-senha",
      });
      navigate("/auth", { replace: true });
    }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
      setTimeout(() => navigate("/", { replace: true }), 2000);
    } catch (error: unknown) {
      const raw = error instanceof Error ? error.message : "";
      const lower = raw.toLowerCase();
      let description = "Não foi possível trocar a senha. Tente novamente.";
      if (
        lower.includes("pwned") ||
        lower.includes("compromised") ||
        lower.includes("leaked") ||
        lower.includes("breach")
      ) {
        description =
          "Esta senha foi encontrada em vazamentos públicos de dados. Escolha uma senha única e mais forte.";
      } else if (lower.includes("weak") || lower.includes("password should")) {
        description =
          "Senha muito fraca. Use pelo menos 10 caracteres, com letras maiúsculas, números e símbolos.";
      }
      toast.error("Senha não aceita", { description });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-xl bg-gradient-primary flex items-center justify-center mx-auto mb-4 shadow-glow">
            <Layers className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-xl font-display font-semibold text-foreground">Redefinir senha</h1>
        </div>
        <div className="bg-card border border-border rounded-lg p-6">
          {success ? (
            <div className="text-center py-4">
              <CheckCircle className="w-12 h-12 text-primary mx-auto mb-3" />
              <p className="text-foreground font-medium">Senha redefinida!</p>
              <p className="text-sm text-muted-foreground">Redirecionando...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">Nova senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10"
                    required
                    minLength={10}
                    autoComplete="new-password"
                    aria-describedby="regra-senha"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                  </Button>
                </div>
                <p id="regra-senha" className="text-caption text-muted-foreground">
                  Use pelo menos 10 caracteres. Letra maiúscula, número e símbolo deixam a senha
                  mais forte.
                </p>
                <PasswordStrength password={password} />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-primary text-primary-foreground"
              >
                Salvar nova senha
              </Button>
              <button
                type="button"
                onClick={async () => {
                  await supabase.auth.signOut({ scope: "local" });
                  navigate("/auth", { replace: true });
                }}
                className="mt-4 block w-full text-center text-body text-primary hover:underline"
              >
                Voltar ao login
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </main>
  );
};

export default ResetPassword;
