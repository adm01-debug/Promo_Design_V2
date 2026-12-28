import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { typedRpc } from "../lib/typed-rpc";

/** Tabelas que o banco sabe listar e devolver (`listar_arquivados`, `restaurar_arquivado`). */
export const TIPOS_ARQUIVADOS = {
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

export function useArquivados(organizationId: string | null, tipo: TipoArquivado, ativo: boolean) {
  const qc = useQueryClient();

  const consulta = useQuery({
    queryKey: ["arquivados", organizationId, tipo],
    enabled: !!organizationId && ativo,
    queryFn: async () => {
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
