import { useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { useVisibilityPolling } from "@/hooks/use-visibility-polling";
import { ErrorLogger } from "@/lib/error-logger";
import { STATUS_CONFIG, type OsStatus } from "./use-service-orders";

const POLL_INTERVAL = 10_000; // 10 seconds

/**
 * Polls for service_orders changes with visibility-aware rate limiting.
 * Pauses when the tab is hidden and slows down when blurred,
 * avoiding unnecessary DB load during long idle sessions.
 *
 * O filtro e por organizacao (policy `Org members can view service orders`),
 * nao por `user_id`: sem ele as OS criadas ou movidas por outro membro da
 * equipe nunca chegavam ao painel.
 */
export function useServiceOrderRealtime() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const lastCheckRef = useRef<string>(new Date().toISOString());

  const poll = useCallback(async () => {
    if (!user) return;

    // O marcador so avanca depois de a consulta dar certo. Antes ele subia
    // primeiro: se a rede ou o banco falhassem, as OS daquela janela eram
    // perdidas para sempre (a proxima consulta comecava depois delas) e o
    // erro era descartado em silencio.
    const since = lastCheckRef.current;
    const checkedAt = new Date().toISOString();

    const { data, error } = await supabase
      .from("service_orders")
      .select("os_number, product_name, status, updated_at")
      .gt("updated_at", since);

    if (error) {
      ErrorLogger.warn("Falha ao verificar OS atualizadas; tentando de novo", { error, since });
      return;
    }

    lastCheckRef.current = checkedAt;

    if (data && data.length > 0) {
      queryClient.invalidateQueries({ queryKey: ["service-orders"] });

      for (const row of data) {
        const statusLabel = STATUS_CONFIG[row.status as OsStatus]?.label ?? row.status;
        toast(`OS ${row.os_number} atualizada`, {
          description: `${row.product_name} → ${statusLabel}`,
        });
      }
    }
  }, [user, queryClient]);

  useVisibilityPolling(poll, POLL_INTERVAL, !!user, "Ordens de serviço");
}
