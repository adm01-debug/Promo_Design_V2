import { useCallback, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useOrganizations } from "@/hooks/use-organization";
import { toast } from "sonner";
import { mensagemErro } from "@/lib/mensagem-erro";

export interface CharacterProfile {
  id: string;
  name: string;
  avatar: string;
  style: string;
  traits: string[];
  outfits: string[];
  poses: string[];
  createdAt: string;
  favorite: boolean;
}

/** Chave legada: personagens gravados antes da tabela existir. */
const STORAGE_KEY = "character-studio-characters";

function readStored(): CharacterProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is CharacterProfile =>
        !!c &&
        typeof c.id === "string" &&
        typeof c.name === "string" &&
        typeof c.avatar === "string" &&
        Array.isArray(c.traits) &&
        Array.isArray(c.outfits) &&
        Array.isArray(c.poses),
    );
  } catch {
    return [];
  }
}

function rowToProfile(r: {
  id: string;
  name: string;
  avatar: string;
  style: string;
  traits: string[];
  outfits: string[];
  poses: string[];
  favorite: boolean;
  created_at: string;
}): CharacterProfile {
  return {
    id: r.id,
    name: r.name,
    avatar: r.avatar,
    style: r.style,
    traits: r.traits ?? [],
    outfits: r.outfits ?? [],
    poses: r.poses ?? [],
    favorite: r.favorite,
    createdAt: r.created_at,
  };
}

/**
 * Personagens do Character Studio da organização atual.
 *
 * Vivem em `public.character_profiles` (RLS por `is_member_of`), portanto
 * aparecem em qualquer dispositivo do time. O `localStorage` antigo e lido uma
 * unica vez: o que existir la e migrado para a tabela e a chave e apagada, para
 * que dois navegadores não ressuscitem perfis ja removidos no servidor.
 */
export function useCharacterProfiles() {
  const qc = useQueryClient();
  const { currentOrgId } = useOrganizations();

  const query = useQuery({
    queryKey: ["character-profiles", currentOrgId],
    enabled: !!currentOrgId,
    queryFn: async (): Promise<CharacterProfile[]> => {
      if (!currentOrgId) throw new Error("missing_scope");
      const { data, error } = await supabase
        .from("character_profiles")
        .select("id, name, avatar, style, traits, outfits, poses, favorite, created_at")
        .eq("organization_id", currentOrgId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map(rowToProfile);
    },
  });

  // Migracao unica do que estava so no navegador.
  const migrate = useMutation({
    mutationFn: async (profiles: CharacterProfile[]) => {
      if (!currentOrgId) throw new Error("missing_scope");
      const rows = profiles.map((p) => ({
        organization_id: currentOrgId,
        name: p.name.slice(0, 80),
        avatar: p.avatar,
        style: p.style,
        traits: p.traits,
        outfits: p.outfits,
        poses: p.poses,
        favorite: p.favorite,
      }));
      const { error } = await supabase.from("character_profiles").insert(rows);
      if (error) throw error;
    },
    onSuccess: () => {
      localStorage.removeItem(STORAGE_KEY);
      void qc.invalidateQueries({ queryKey: ["character-profiles", currentOrgId] });
    },
    // Migracao e melhor-esforco: sem permissao de escrita o localStorage fica
    // intacto e nada se perde.
    onError: () => {},
  });

  useEffect(() => {
    // Falhou (sem permissão ou sem internet): tenta de novo só na próxima visita, sem laço.
    if (!currentOrgId || !query.isSuccess || !migrate.isIdle) return;
    const legacy = readStored();
    if (legacy.length === 0) return;
    migrate.mutate(legacy);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentOrgId, query.isSuccess, migrate.isIdle]);

  const add = useMutation({
    mutationFn: async (character: CharacterProfile) => {
      if (!currentOrgId) throw new Error("missing_scope");
      const { data, error } = await supabase
        .from("character_profiles")
        .insert({
          organization_id: currentOrgId,
          name: character.name.slice(0, 80),
          avatar: character.avatar,
          style: character.style,
          traits: character.traits,
          outfits: character.outfits,
          poses: character.poses,
          favorite: character.favorite,
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["character-profiles", currentOrgId] });
    },
    onError: (err) => toast.error(mensagemErro(err, "salvar o personagem")),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("character_profiles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["character-profiles", currentOrgId] });
    },
    onError: (err) => toast.error(mensagemErro(err, "arquivar o personagem")),
  });

  const toggleFavorite = useMutation({
    mutationFn: async ({ id, favorite }: { id: string; favorite: boolean }) => {
      const { error } = await supabase
        .from("character_profiles")
        .update({ favorite: !favorite, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["character-profiles", currentOrgId] });
    },
    onError: (err) => toast.error(mensagemErro(err, "favoritar o personagem")),
  });

  const characters = query.data ?? [];

  return {
    characters,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    error: query.error as Error | null,
    add: useCallback((c: CharacterProfile) => add.mutate(c), [add]),
    remove: useCallback((id: string) => remove.mutate(id), [remove]),
    toggleFavorite: useCallback(
      (id: string) => {
        const current = (query.data ?? []).find((c) => c.id === id);
        toggleFavorite.mutate({ id, favorite: current?.favorite ?? false });
      },
      [query.data, toggleFavorite],
    ),
    isSaving: add.isPending,
  };
}
