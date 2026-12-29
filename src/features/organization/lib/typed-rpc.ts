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

// `supabase.rpc` usa `this`: guardado solto numa constante, falha em toda chamada.
export const typedRpc = ((fn: never, args: never) => supabase.rpc(fn, args)) as unknown as TypedRpc;
