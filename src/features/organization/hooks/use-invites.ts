import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import type { AppRole } from "@/hooks/use-organization";
import { toast } from "sonner";
import { ErrorLogger } from "@/lib/error-logger";
import { mensagemErro } from "@/lib/mensagem-erro";

export interface OrganizationInvite {
  id: string;
  organization_id: string;
  email: string;
  role: AppRole;
  invited_by: string;
  token: string;
  expires_at: string;
  created_at: string;
  accepted_at: string | null;
  organizations?: {
    name: string;
  } | null;
}

export function useOrganizationInvites(organizationId: string | null) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const queryKey = ["org-invites", organizationId];

  const query = useQuery({
    queryKey,
    enabled: !!user,
    queryFn: async (): Promise<OrganizationInvite[]> => {
      // Os dois ramos sao necessarios: admin ve os da org; o convidado so ve o
      // proprio convite e nao e membro da org, entao precisa filtrar por e-mail.
      let q = supabase.from("organization_invites").select("*, organizations(name)");

      if (organizationId) {
        q = q.eq("organization_id", organizationId);
      } else if (user?.email) {
        q = q
          .eq("email", user.email)
          .is("accepted_at", null)
          .gt("expires_at", new Date().toISOString());
      } else {
        return [];
      }

      const { data, error } = await q.order("created_at", { ascending: false });

      if (error) {
        ErrorLogger.error("Failed to fetch organization invites", error, { organizationId });
        throw error;
      }
      return (data ?? []) as unknown as OrganizationInvite[];
    },
  });

  const createInvite = useMutation({
    mutationFn: async ({ email, role }: { email: string; role: AppRole }) => {
      if (!user || !organizationId) throw new Error("Contexto inválido");

      const requestId = crypto.randomUUID();
      ErrorLogger.info("Creating organization invite", { email, role, organizationId, requestId });

      const { data, error } = await supabase
        .from("organization_invites")
        .insert({
          organization_id: organizationId,
          email,
          role,
          invited_by: user.id,
        })
        .select()
        .single();

      // Nao existe provedor de e-mail no projeto. O convite fica registrado e o
      // convidado ve o aviso no dashboard: sem a policy de SELECT para o proprio
      // e-mail (migration 20261227210000) o aviso nunca aparecia.

      if (error) {
        if (error.code === "23505")
          throw new Error("Já existe um convite pendente para este e-mail.");
        ErrorLogger.error("Failed to create organization invite", error, {
          email,
          organizationId,
          requestId,
        });
        throw error;
      }
      return data;
    },
    onSuccess: (data: { email?: string } | null) => {
      qc.invalidateQueries({ queryKey });
      toast.success("Convite registrado", {
        description: `${data?.email ?? "O convidado"} entra com o próprio e-mail e aceita o convite no dashboard.`,
      });
    },
    onError: (err) => {
      toast.error(mensagemErro(err, "enviar o convite"));
    },
  });

  const deleteInvite = useMutation({
    meta: { avisarSemConexao: true },
    mutationFn: async (inviteId: string) => {
      const requestId = crypto.randomUUID();
      const { error } = await supabase.from("organization_invites").delete().eq("id", inviteId);

      if (error) {
        ErrorLogger.error("Failed to delete invite", error, { inviteId, requestId });
        throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
      toast.success("Convite cancelado.");
    },
  });

  const acceptInvite = useMutation({
    mutationFn: async (token: string) => {
      const requestId = crypto.randomUUID();
      const { data, error } = await supabase.rpc("accept_organization_invite", { _token: token });
      if (error) {
        ErrorLogger.error("Failed to accept invite", error, { requestId });
        throw error;
      }
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["org-memberships"] });
      toast.success("Convite aceito! Bem-vindo à organização.");
    },
    onError: (err) => {
      // Sem isto a recusa do RPC (convite vencido, ja usado) nao aparecia: o botao so "nao reagia".
      toast.error(mensagemErro(err, "aceitar o convite"));
    },
  });

  return {
    invites: query.data ?? [],
    isLoading: query.isLoading,
    createInvite,
    deleteInvite,
    acceptInvite,
  };
}
