import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { parseResponse } from "@/lib/parse-response";

const requeueOsWebhookSchema = z.object({
  ok: z.boolean(),
  event_id: z.string(),
  status: z.string(),
});

export type RequeueOsWebhookResult = z.infer<typeof requeueOsWebhookSchema>;

const ERROR_MESSAGES: Record<string, string> = {
  ERR_EVENT_NOT_FOUND: "Este evento não existe mais na fila.",
  ERR_NOT_MEMBER: "Você não tem acesso a esta ordem de serviço.",
  ERR_ALREADY_DELIVERED: "Este evento já foi entregue ao ERP.",
};

/**
 * Devolve um evento preso da fila para o próximo ciclo do dispatcher
 * (status pending, tentativas zeradas). A RPC requeue_os_webhook valida
 * a permissao no banco.
 */
export function useRequeueOsWebhook() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (eventId: string): Promise<RequeueOsWebhookResult> => {
      const { data, error } = await supabase.rpc("requeue_os_webhook", {
        _event_id: eventId,
      });

      if (error) throw error;
      return parseResponse(requeueOsWebhookSchema, data, "requeue_os_webhook");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["os-webhook-queue"] });
      toast({
        title: "Evento reprocessado",
        description: "O evento voltou para a fila e será enviado no próximo ciclo.",
      });
    },
    onError: (error: Error) => {
      const known = Object.entries(ERROR_MESSAGES).find(([code]) => error.message.includes(code));
      toast({
        title: "Falha ao reprocessar",
        description: known?.[1] ?? "Não foi possível reprocessar o evento.",
        variant: "destructive",
      });
    },
  });
}
