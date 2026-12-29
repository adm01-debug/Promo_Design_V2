import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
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
  ERR_ALREADY_DELIVERED: "Este evento já foi entregue.",
  ERR_SEM_DESTINO:
    "A ordem de serviço só é enviada quando fica pronta ou entregue. Nesta situação não há o que reenviar.",
  ERR_OS_DESCONHECIDA_NO_DESTINO:
    "O Fast Gravações nunca recebeu esta ordem de serviço. Reenviar agora abriria um serviço novo para uma peça já entregue.",
};

/**
 * Reenvia um evento legado da fila aposentada pelo caminho vivo
 * (integration_queue, destino fast_gravacoes), com a situacao atual da OS. A
 * RPC requeue_os_webhook valida a permissao no banco e marca a linha antiga
 * como descartada.
 */
export function useRequeueOsWebhook() {
  const queryClient = useQueryClient();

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
      toast.success("Evento reenviado", {
        description:
          "A entrega agora segue pela fila de integração (aba Champions, Supply e Fast Gravações).",
      });
    },
    onError: (error: Error) => {
      const known = Object.entries(ERROR_MESSAGES).find(([code]) => error.message.includes(code));
      toast.error("Não foi possível reprocessar o envio. Tente novamente.", {
        description: known?.[1] ?? "Não foi possível reprocessar o evento.",
      });
    },
  });
}
