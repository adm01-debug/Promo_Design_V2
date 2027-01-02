import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Shield, ArrowLeft, LogOut } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { ErrorLogger } from "@/lib/error-logger";

interface MfaChallengeProps {
  onSuccess: () => void;
  onCancel?: () => void;
}

const MfaChallenge = ({ onSuccess, onCancel }: MfaChallengeProps) => {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  const handleVerify = async () => {
    if (code.length < 6) return;

    setLoading(true);
    setError(null);

    try {
      const factors = await supabase.auth.mfa.listFactors();
      if (factors.error) throw factors.error;

      const totpFactor = factors.data.totp.find((f) => f.status === "verified");
      if (!totpFactor) {
        setError("Não encontramos um autenticador nesta conta.");
        setLoading(false);
        return;
      }

      const challenge = await supabase.auth.mfa.challenge({ factorId: totpFactor.id });
      if (challenge.error) throw challenge.error;

      const verify = await supabase.auth.mfa.verify({
        factorId: totpFactor.id,
        challengeId: challenge.data.id,
        code,
      });

      if (verify.error) {
        toast.error("Código incorreto. Confira no aplicativo e tente novamente.");
        setError("Código incorreto. Confira no aplicativo e tente novamente.");
        setCode("");
        return;
      }

      toast.success("Acesso confirmado.");
      onSuccess();
    } catch (err: unknown) {
      ErrorLogger.error("Falha ao verificar o código do autenticador", err);
      setError("Não foi possível verificar o código. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  // Saída sempre disponível: quem perdeu o autenticador precisa conseguir
  // descartar a sessão pela metade (AAL1) e voltar ao login.
  const handleSignOut = async () => {
    setLeaving(true);
    setError(null);
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      toast.info("Sessão encerrada. Entre novamente para continuar.");
      onCancel?.();
    } catch (err: unknown) {
      ErrorLogger.error("Falha ao sair da sessão pendente de segundo fator", err);
      setError("Não foi possível sair. Tente novamente.");
    } finally {
      setLeaving(false);
    }
  };

  useEffect(() => {
    if (code.length === 6) {
      handleVerify();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  return (
    <div className="space-y-6 max-w-sm mx-auto">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <Shield className="w-6 h-6 text-primary" />
        </div>
        <p className="text-sm text-muted-foreground">
          Digite o código de 6 dígitos do seu aplicativo autenticador.
        </p>
      </div>

      <div className="space-y-4">
        <div className="flex justify-center">
          <InputOTP maxLength={6} value={code} onChange={setCode} disabled={loading} autoFocus>
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
        </div>

        {error && (
          <p role="alert" className="text-body text-destructive text-center">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <Button
            onClick={handleVerify}
            disabled={loading || code.length < 6}
            className="w-full bg-gradient-primary"
          >
            Verificar código
          </Button>
          {onCancel && (
            <Button
              variant="ghost"
              onClick={handleSignOut}
              disabled={loading || leaving}
              className="w-full text-xs"
            >
              <ArrowLeft className="w-4 h-4 " /> Voltar ao login
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={handleSignOut}
            disabled={loading || leaving}
            className="w-full text-xs"
          >
            <LogOut className="w-4 h-4 " /> Sair e entrar com outra conta
          </Button>
        </div>
      </div>
    </div>
  );
};

export default MfaChallenge;
