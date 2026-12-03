import { supabase } from "@/integrations/supabase/client";

/**
 * RPCs que ainda não estão nos tipos gerados do Supabase (funções de
 * observabilidade criadas direto no banco). Mantém um único cast tipado no
 * lugar de repetir `supabase.rpc as unknown as (...)` em cada painel.
 */
export type TypedRpc = <T>(
  fn: string,
  args: Record<string, unknown>,
) => Promise<{ data: T | null; error: { message: string } | null }>;

export const typedRpc = supabase.rpc as unknown as TypedRpc;
