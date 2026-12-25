import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { mensagemErro } from "@/lib/mensagem-erro";

export interface MfaEnrollment {
  factorId: string;
  qrCode: string;
  secret: string;
}

/**
 * Enrollment e verificação de TOTP pelo próprio produto (Supabase Auth MFA),
 * em vez de mandar o usuário para o dashboard do Supabase.
 */
export function useMfa() {
  const { user, isMfaStrong } = useAuth();
  const qc = useQueryClient();

  const [enrollment, setEnrollment] = useState<MfaEnrollment | null>(null);
  // Fator verificado que já existe na conta mas a sessão está em AAL1
  // (login sem informar o código) — precisa ser desafiado, não re-enrolled.
  const [pendingFactorId, setPendingFactorId] = useState<string | null>(null);

  useEffect(() => {
    if (isMfaStrong) {
      setPendingFactorId(null);
      return;
    }
    const verified = user?.factors?.find((f) => f.status === "verified");
    setPendingFactorId(verified?.id ?? null);
  }, [user, isMfaStrong]);

  const enroll = useMutation({
    mutationFn: async (): Promise<MfaEnrollment> => {
      // Limpa fatores TOTP não verificados para não acumular "unverified"
      // na conta a cada clique.
      const unverified = (user?.factors ?? []).filter(
        (f) => f.status === "unverified" && f.factor_type === "totp",
      );
      for (const f of unverified) {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `App autenticador ${new Date().toLocaleDateString("pt-BR")}`,
      });
      if (error) throw error;
      return {
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      };
    },
    onSuccess: (data) => {
      setEnrollment(data);
      setPendingFactorId(data.factorId);
    },
    onError: (e: Error) => toast.error(mensagemErro(err, "começar a verificação em duas etapas")),
  });

  const verify = useMutation({
    mutationFn: async ({ factorId, code }: { factorId: string; code: string }) => {
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId,
      });
      if (challengeError) throw challengeError;

      const { error } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.id,
        code: code.trim(),
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Verificação em duas etapas confirmada");
      setEnrollment(null);
      // Recarrega a sessão para o contexto ler o novo `aal` do JWT.
      await supabase.auth.refreshSession();
      qc.invalidateQueries();
    },
    onError: (e: Error) =>
      toast.error(
        (e as { code?: string }).code === "invalid_code"
          ? "Código incorreto. Confira no aplicativo e tente novamente."
          : mensagemErro(err, "confirmar o código"),
      ),
  });

  const unenroll = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) throw error;
      const totp = data?.totp.find((f) => f.status === "verified") ?? data?.totp[0];
      if (!totp) throw new Error("Nenhum fator TOTP encontrado na conta");
      const { error: unenrollError } = await supabase.auth.mfa.unenroll({
        factorId: totp.id,
      });
      if (unenrollError) throw unenrollError;
    },
    onSuccess: async () => {
      toast.success("Verificação em duas etapas desativada");
      setEnrollment(null);
      setPendingFactorId(null);
      await supabase.auth.refreshSession();
      qc.invalidateQueries();
    },
    onError: (e: Error) => toast.error(mensagemErro(err, "desativar a verificação em duas etapas")),
  });

  return {
    enrollment,
    pendingFactorId,
    enroll,
    verify,
    unenroll,
    resetEnrollment: () => setEnrollment(null),
    hasVerifiedFactor: (user?.factors ?? []).some((f) => f.status === "verified"),
  };
}
