import { useOrganizationContext, type AppRole } from "@/contexts/OrganizationContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type { Organization, OrgMembership, AppRole } from "@/contexts/OrganizationContext";

export function useOrganizations() {
  return useOrganizationContext();
}

export function useOrgMembers(organizationId: string | null) {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["org-members", organizationId],
    enabled: !!organizationId,
    queryFn: async () => {
      if (!organizationId) return [];
      const { data, error } = await supabase
        .from("organization_members")
        .select("id, user_id, role, created_at")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const updateRole = useMutation({
    mutationFn: async ({ memberId, role }: { memberId: string; role: AppRole }) => {
      const { error } = await supabase
        .from("organization_members")
        .update({ role })
        .eq("id", memberId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Papel atualizado");
      return qc.invalidateQueries({ queryKey: ["org-members", organizationId] });
    },
    onError: () => toast.error("Não foi possível mudar o papel. Tente novamente."),
  });

  const removeMember = useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await supabase.from("organization_members").delete().eq("id", memberId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Membro removido");
      return qc.invalidateQueries({ queryKey: ["org-members", organizationId] });
    },
    onError: () => toast.error("Não foi possível remover o membro. Tente novamente."),
  });

  return { members: query.data ?? [], isLoading: query.isLoading, updateRole, removeMember };
}
