import { supabase } from "@/integrations/supabase/client";

/** Chamada tipada da edge function admin-maintenance. */
export async function invokeMaintenance<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("admin-maintenance", { body });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data as T;
}
