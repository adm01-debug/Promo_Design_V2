import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { escapeLike } from "@/lib/busca-postgrest";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import type { Database, Json } from "@/integrations/supabase/types";

export type AssetType = "logo" | "art" | "photo" | "mockup" | "document" | "other";

export interface Asset {
  id: string;
  organization_id: string;
  client_id: string | null;
  name: string;
  description: string | null;
  asset_type: AssetType;
  file_path: string;
  file_size: number | null;
  mime_type: string | null;
  width: number | null;
  height: number | null;
  dominant_colors: string[];
  thumbnail_path: string | null;
  tags: string[];
  metadata: Record<string, unknown>;
  version: number;
  parent_asset_id: string | null;
  is_archived: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
  ocr_text?: string | null;
  ocr_status?: string;
  /** Populated only by search_assets_ranked RPC when match came from OCR text. */
  ocr_match?: boolean;
}

export interface AssetFilters {
  clientId?: string | null;
  assetType?: AssetType | "all";
  assetTypes?: AssetType[];
  tags?: string[];
  tagsMode?: "all" | "any";
  search?: string;
  includeArchived?: boolean;
  archivedOnly?: boolean;
  sortBy?: "created_at" | "updated_at" | "name" | "file_size" | "version" | "relevance";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
  /** Minimum file size in bytes (inclusive). */
  minSize?: number | null;
  /** Maximum file size in bytes (inclusive). */
  maxSize?: number | null;
  /** Filter to assets updated at or after this ISO timestamp. */
  updatedAfter?: string | null;
}

export interface AssetInsert {
  organization_id: string;
  client_id?: string | null;
  name: string;
  description?: string | null;
  asset_type: AssetType;
  file_path: string;
  file_size?: number | null;
  mime_type?: string | null;
  width?: number | null;
  height?: number | null;
  dominant_colors?: string[];
  thumbnail_path?: string | null;
  tags?: string[];
  metadata?: Json;
  parent_asset_id?: string | null;
  version?: number;
}

export const MIN_SEARCH_LENGTH = 3;

function sanitizeSearchTerm(term: string): string {
  return term.replace(/[%,()]/g, " ").trim();
}

/**
 * Opcao "Sem cliente" da UI: assets cujo `client_id` esta vazio.
 * `useDamLibraryResults` ja converte "none" em `null`, entao o nulo tambem e "sem cliente".
 */
function onlyWithoutClient(clientId: string | null | undefined): boolean {
  return clientId === "none" || clientId === null;
}

export function useAssets(organizationId: string | null, filters: AssetFilters = {}) {
  const qc = useQueryClient();
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ["assets", organizationId, filters],
    enabled: !!organizationId,
    // Cache tuning: keep previous results visible while a new query (e.g. typing) is in
    // flight to avoid layout flash; treat data as fresh for 30s and keep in memory 5min.
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      if (!organizationId) throw new Error("missing_scope");
      const sortBy = filters.sortBy ?? "created_at";
      const sortDir = filters.sortDir ?? "desc";
      const hasPagination = typeof filters.pageSize === "number" && filters.pageSize > 0;
      const page = Math.max(1, filters.page ?? 1);
      const pageSize = filters.pageSize ?? 0;
      const searchTerm = filters.search?.trim() ?? "";
      const effectiveSearch =
        searchTerm.length >= MIN_SEARCH_LENGTH ? sanitizeSearchTerm(searchTerm) : "";
      const useRelevance = sortBy === "relevance" && effectiveSearch.length > 0;

      if (useRelevance) {
        const limit = hasPagination ? pageSize : 1000;
        const offset = hasPagination ? (page - 1) * pageSize : 0;
        const rpcArgs: Database["public"]["Functions"]["search_assets_ranked"]["Args"] = {
          _org_id: organizationId,
          _query: effectiveSearch,
          _tags_mode: filters.tagsMode ?? "all",
          _include_archived: filters.archivedOnly ? true : (filters.includeArchived ?? false),
          _limit: limit,
          _offset: offset,
        };
        if (onlyWithoutClient(filters.clientId)) {
          rpcArgs._only_without_client = true;
        } else if (filters.clientId) {
          rpcArgs._client_id = filters.clientId;
        }
        const types =
          filters.assetTypes && filters.assetTypes.length > 0
            ? filters.assetTypes
            : filters.assetType && filters.assetType !== "all"
              ? [filters.assetType]
              : null;
        if (types) rpcArgs._asset_types = types;
        if (filters.tags && filters.tags.length > 0) rpcArgs._tags = filters.tags;
        if (typeof filters.minSize === "number") rpcArgs._min_size = filters.minSize;
        if (typeof filters.maxSize === "number") rpcArgs._max_size = filters.maxSize;
        if (filters.updatedAfter) rpcArgs._updated_after = filters.updatedAfter;
        const { data, error } = await supabase.rpc("search_assets_ranked", rpcArgs);
        if (error) throw error;
        const rows = data ?? [];
        const filteredRows = filters.archivedOnly ? rows.filter((r) => r.is_archived) : rows;
        return {
          rows: filteredRows as unknown as Asset[],
          total: filters.archivedOnly ? filteredRows.length : (rows[0]?.total_count ?? 0),
        };
      }

      let q = supabase
        .from("assets")
        .select("*", hasPagination ? { count: "exact" } : {})
        .eq("organization_id", organizationId)
        .order(sortBy === "relevance" ? "created_at" : sortBy, { ascending: sortDir === "asc" });
      if (filters.archivedOnly) {
        q = q.eq("is_archived", true);
      } else if (!filters.includeArchived) {
        q = q.eq("is_archived", false);
      }
      if (onlyWithoutClient(filters.clientId)) {
        q = q.is("client_id", null);
      } else if (filters.clientId) {
        q = q.eq("client_id", filters.clientId);
      }
      if (filters.assetTypes && filters.assetTypes.length > 0) {
        q = q.in("asset_type", filters.assetTypes);
      } else if (filters.assetType && filters.assetType !== "all") {
        q = q.eq("asset_type", filters.assetType);
      }
      if (filters.tags && filters.tags.length > 0) {
        if ((filters.tagsMode ?? "all") === "any") {
          q = q.overlaps("tags", filters.tags);
        } else {
          q = q.contains("tags", filters.tags);
        }
      }
      if (effectiveSearch) {
        const term = escapeLike(effectiveSearch);
        q = q.or(`name.ilike.%${term}%,description.ilike.%${term}%`);
      }
      if (typeof filters.minSize === "number") q = q.gte("file_size", filters.minSize);
      if (typeof filters.maxSize === "number") q = q.lte("file_size", filters.maxSize);
      if (filters.updatedAfter) q = q.gte("updated_at", filters.updatedAfter);
      if (hasPagination) {
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;
        q = q.range(from, to);
      }
      const { data, error, count } = await q;
      if (error) throw error;
      return {
        rows: (data ?? []) as unknown as Asset[],
        total: count ?? data?.length ?? 0,
      };
    },
  });

  const create = useMutation({
    mutationFn: async (input: AssetInsert) => {
      if (!user) throw new Error("Sessao ausente");
      const { data, error } = await supabase
        .from("assets")
        .insert({ ...input, created_by: user.id })
        .select()
        .single();
      if (error) throw error;
      return data as unknown as Asset;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assets", organizationId] }),
  });

  const update = useMutation({
    mutationFn: async ({
      id,
      patch,
      lockVersion,
    }: {
      id: string;
      patch: Partial<AssetInsert> & { is_archived?: boolean };
      lockVersion?: number;
    }) => {
      let q = supabase.from("assets").update(patch).eq("id", id);
      if (typeof lockVersion === "number") {
        q = q.eq("lock_version", lockVersion);
      }
      const { data, error } = await q.select().single();
      if (error) {
        if (error.code === "PGRST116") {
          throw new Error(
            "Conflito de concorrência: o registro foi alterado ou excluído por outro usuário.",
          );
        }
        throw error;
      }
      return data as unknown as Asset;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assets", organizationId] }),
  });

  const archive = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("assets")
        .update({ is_archived: true, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assets", organizationId] }),
  });

  const restore = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("assets")
        .update({ is_archived: false, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assets", organizationId] }),
  });

  const remove = useMutation({
    mutationFn: async (asset: Asset) => {
      const paths = [asset.file_path];
      if (asset.thumbnail_path) paths.push(asset.thumbnail_path);
      const { error: storageError } = await supabase.storage.from("assets").remove(paths);
      // Falha no storage antes era engolida: o registro sumia e o arquivo ficava orfao.
      if (storageError) throw storageError;
      const { error } = await supabase.from("assets").delete().eq("id", asset.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assets", organizationId] }),
  });

  const restoreMany = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase
        .from("assets")
        .update({ is_archived: false, updated_at: new Date().toISOString() })
        .in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assets", organizationId] }),
  });

  const purgeMany = useMutation<number, Error, string[], unknown>({
    mutationFn: async (ids: string[]) => {
      const { data, error } = await supabase
        .from("assets")
        .select("id,file_path,thumbnail_path")
        .in("id", ids)
        .eq("is_archived", true);
      if (error) throw error;

      const targets = data ?? [];
      const paths: string[] = [];
      for (const asset of targets) {
        if (asset.file_path) paths.push(asset.file_path);
        if (asset.thumbnail_path) paths.push(asset.thumbnail_path);
      }
      if (paths.length > 0) {
        const { error: storageError } = await supabase.storage.from("assets").remove(paths);
        if (storageError) throw storageError;
      }

      const { error: deleteError } = await supabase
        .from("assets")
        .delete()
        .in("id", ids)
        .eq("is_archived", true);
      if (deleteError) throw deleteError;
      return targets.length;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["assets", organizationId] }),
  });

  return {
    assets: query.data?.rows ?? [],
    total: query.data?.total ?? 0,
    page: filters.page ?? 1,
    pageSize: filters.pageSize ?? 0,
    totalPages: filters.pageSize
      ? Math.max(1, Math.ceil((query.data?.total ?? 0) / filters.pageSize))
      : 1,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
    create,
    update,
    archive,
    restore,
    restoreMany,
    purgeMany,
    remove,
  };
}

export async function getAssetSignedUrl(path: string, expiresIn = 3600): Promise<string | null> {
  const { data, error } = await supabase.storage.from("assets").createSignedUrl(path, expiresIn);
  if (error) return null;
  return data.signedUrl;
}

/**
 * Returns all versions of an asset chain (root + descendants) ordered by version DESC.
 * The "root" is the original asset (parent_asset_id IS NULL); all later versions point to it.
 */
export function useAssetVersions(asset: Asset | null) {
  const rootId = asset ? (asset.parent_asset_id ?? asset.id) : null;
  return useQuery({
    queryKey: ["asset-versions", rootId],
    enabled: !!rootId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("assets")
        .select("*")
        .or(`id.eq.${rootId},parent_asset_id.eq.${rootId}`)
        .order("version", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Asset[];
    },
  });
}

/**
 * Resolves the latest version available in the version chain of a given asset.
 * Returns { current, latest, hasUpdate } where hasUpdate is true when latest.id !== assetId.
 */
export function useLatestAssetVersion(assetId: string | null) {
  return useQuery({
    queryKey: ["asset-latest", assetId],
    enabled: !!assetId,
    queryFn: async () => {
      if (!assetId) throw new Error("missing_scope");
      const { data: current, error: e1 } = await supabase
        .from("assets")
        .select("*")
        .eq("id", assetId)
        .maybeSingle();
      if (e1) throw e1;
      if (!current) return { current: null, latest: null, hasUpdate: false };
      const rootId =
        (current as unknown as Asset).parent_asset_id ?? (current as unknown as Asset).id;
      const { data: chain, error: e2 } = await supabase
        .from("assets")
        .select("*")
        .or(`id.eq.${rootId},parent_asset_id.eq.${rootId}`)
        .order("version", { ascending: false })
        .limit(1);
      if (e2) throw e2;
      const latest = ((chain ?? [])[0] ?? current) as unknown as Asset;
      return {
        current: current as unknown as Asset,
        latest,
        hasUpdate: latest.id !== assetId,
      };
    },
  });
}
