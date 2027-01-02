import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
/** Resultado da RPC `integration_os_supply_envio` (E343). */
export interface EnvioSupply {
  os_id: string;
  externa: boolean;
  apta?: boolean;
  faltas: string[];
  event_id: string | null;
  status: "pending" | "delivered" | "skipped" | "failed" | "dead" | null;
  attempts: number | null;
  last_error: string | null;
  delivered_at: string | null;
  next_attempt_at: string | null;
  created_at: string | null;
}

/**
 * Situacao do envio de uma O.S. ao Supply (eventos-inbox, envelope
 * os.fechada@1). So a O.S. externa tem linha em integration_queue destino
 * supply; a resposta traz tambem o que ainda falta preencher.
 */
export function useEnvioSupply(serviceOrderId: string | null | undefined, marca = "") {
  return useQuery({
    // `marca` muda a cada gravacao da O.S.: a fila foi reavaliada no banco.
    queryKey: ["envio-supply", serviceOrderId, marca],
    refetchInterval: (q) => (q.state.data?.status === "pending" ? 15_000 : false),
    enabled: Boolean(serviceOrderId),
    retry: false,
    queryFn: async (): Promise<EnvioSupply> => {
      const { data, error } = await supabase.rpc("integration_os_supply_envio", {
        _os_id: serviceOrderId as string,
      });
      if (error) throw error;
      return data as unknown as EnvioSupply;
    },
  });
}

/**
 * Pede o reenvio: a funcao `requeue_integration_event` devolve a linha para
 * `pending` (so o dono ou membro da org; ja entregue e recusado).
 */
export function useReenviarSupply(serviceOrderId: string | null | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (eventId: string) => {
      const { error } = await supabase.rpc("requeue_integration_event", { _event_id: eventId });
      if (error) throw error;
      return eventId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["envio-supply", serviceOrderId] });
    },
  });
}
