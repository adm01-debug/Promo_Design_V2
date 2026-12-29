import { useCallback } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useOrganizations } from "@/hooks/use-organization";
import { ErrorLogger } from "@/lib/error-logger";

export type TipoDeSaida =
  | "arquivo_original"
  | "link_do_arquivo"
  | "os_pdf"
  | "os_impressao"
  | "arte_final"
  | "mockup"
  | "manual_da_marca"
  | "resumo_do_cliente";

export interface Saida {
  tipo: TipoDeSaida;
  /** Id do arquivo, da OS ou do cliente. Vazio em OS ainda não salva e em mockup. */
  registro?: string | null;
  /** O que saiu, em poucas palavras: nome do arquivo ou número da OS. */
  detalhe?: string;
}

/**
 * Chame antes de baixar, imprimir ou copiar o link. `false` = não ficou registrado, então não sai.
 * Quem e quando são do servidor.
 */
export function useRegistrarSaida() {
  const { currentOrgId } = useOrganizations();
  return useCallback(
    async ({ tipo, registro, detalhe }: Saida): Promise<boolean> => {
      const { error } = await supabase.rpc("registrar_saida", {
        _tipo: tipo,
        _organizacao: currentOrgId ?? undefined,
        _registro: registro ?? undefined,
        _detalhe: detalhe,
      });
      if (!error) return true;
      ErrorLogger.error("Falha ao registrar saida", error, { tipo });
      toast.error("Não foi possível registrar esta saída. Tente de novo.");
      return false;
    },
    [currentOrgId],
  );
}
