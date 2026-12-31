import { MutationCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

/**
 * "always": sem internet a consulta e a gravação falham na hora. No padrão do React Query a
 * consulta parecia vazia e a gravação ficava na fila, enviada sozinha depois, uma por clique.
 */
export const criarQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { networkMode: "always", refetchOnReconnect: true },
      mutations: { networkMode: "always" },
    },
    mutationCache: new MutationCache({
      // Rede de segurança para as gravações que não têm aviso próprio.
      onError: (_erro, _variaveis, _contexto, mutation) => {
        if (navigator.onLine || mutation.options.onError) return;
        toast.error("Sem conexão. Nada foi salvo.", { id: "sem-conexao" });
      },
    }),
  });
