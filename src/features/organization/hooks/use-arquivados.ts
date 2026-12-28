import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { typedRpc } from "../lib/typed-rpc";

/**
 * O que a tela sabe listar e devolver. Quase tudo passa por `listar_arquivados` e
 * `restaurar_arquivado`; ordem de serviço usa a marca que já tinha, `deleted_at`.
 */
export const TIPOS_ARQUIVADOS = {
  service_orders: "Ordens de serviço",
  mockup_drafts: "Rascunhos e modelos",
  clients: "Clientes",
  client_contacts: "Contatos de clientes",
  dam_collections: "Coleções",
  catalog_products: "Produtos",
  product_categories: "Categorias de produto",
  magic_up_prompts: "Prompts do Magic Up",
  magic_up_styles: "Estilos do Magic Up",
  magicup_history: "Imagens geradas",
  character_profiles: "Personagens",
} as const;

export type TipoArquivado = keyof typeof TIPOS_ARQUIVADOS;

export interface Arquivado {
  id: string;
  nome: string | null;
  arquivado_em: string;
  arquivado_por: string | null;
}

/** O banco devolve no máximo isto por tipo, do mais recente para o mais antigo. */
export const LIMITE_ARQUIVADOS = 500;

const NOME_REPETIDO = "ja existe um registro ativo com esse nome";

async function listarOrdens(organizationId: string | null): Promise<Arquivado[]> {
  if (!organizationId) return [];
  const { data, error } = await supabase
    .from("service_orders")
    .select("id, os_number, client_name, deleted_at")
    .eq("organization_id", organizationId)
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false })
    .limit(LIMITE_ARQUIVADOS);
  if (error) throw error;
  return data.map((os) => ({
    id: os.id,
    nome: `OS ${os.os_number} · ${os.client_name}`,
    arquivado_em: os.deleted_at ?? "",
    arquivado_por: null,
  }));
}

async function devolverOrdem(id: string) {
  const { data, error } = await supabase
    .from("service_orders")
    .update({ deleted_at: null })
    .eq("id", id)
    .select("id");
  if (error) throw error;
  // Sem permissão, o banco não acusa erro: só não muda nenhuma linha.
  if (data.length === 0) throw new Error("nenhuma ordem devolvida");
}

export function useArquivados(organizationId: string | null, tipo: TipoArquivado, ativo: boolean) {
  const qc = useQueryClient();

  const consulta = useQuery({
    queryKey: ["arquivados", organizationId, tipo],
    enabled: !!organizationId && ativo,
    queryFn: async () => {
      if (tipo === "service_orders") return listarOrdens(organizationId);
      const { data, error } = await typedRpc<Arquivado[]>("listar_arquivados", {
        _organization_id: organizationId,
        _tabela: tipo,
      });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });

  const devolver = useMutation({
    mutationFn: async (id: string) => {
      if (tipo === "service_orders") return devolverOrdem(id);
      const { error } = await typedRpc<boolean>("restaurar_arquivado", { _tabela: tipo, _id: id });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success("Devolvido. O item voltou para a lista de origem.");
      // O item reaparece na tela de origem, que pode ser qualquer uma.
      return qc.invalidateQueries();
    },
    onError: (erro) =>
      toast.error(
        erro.message.includes(NOME_REPETIDO)
          ? "Já existe um item ativo com esse nome. Mude o nome dele antes de devolver este."
          : "Não foi possível devolver. Tente novamente.",
      ),
  });

  return { ...consulta, itens: consulta.data ?? [], devolver };
}
